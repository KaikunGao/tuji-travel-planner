import { ArrowRight, ArrowUpRight, ChevronRight, Clock3, Compass, LifeBuoy, MapPin, MapPinned, Route, Search, Sparkles, Star, Trash2, Utensils } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { City, SavedPlan } from '../types'
import { FEATURES } from '../lib/features'
import { Button, Card } from './ui'

interface HomeProps {
  cities: City[]
  savedPlans: SavedPlan[]
  hasApiKey: boolean
  onSelectCity: (city: City) => void
  onOpenPlan: (p: SavedPlan) => void
  onDeletePlan: (id: string) => void
  onAiCity: (name: string) => void
  onDeleteAiCity: (id: string) => void
}

/** 给进场动效排队用：第 i 个元素晚 i 拍出现 */
const stagger = (i: number) => ({ '--i': i }) as CSSProperties
const posterVars = (city: City) => ({ '--g0': city.gradient[0], '--g1': city.gradient[1] }) as CSSProperties

export function Home({ cities, savedPlans, hasApiKey, onSelectCity, onOpenPlan, onDeletePlan, onAiCity, onDeleteAiCity }: HomeProps) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const searchRef = useRef<HTMLDivElement>(null)
  const key = q.trim()
  const filtered = useMemo(() => {
    const k = key.toLowerCase()
    if (!k) return cities
    return cities.filter((c) => c.name.includes(k) || c.nameEn.toLowerCase().includes(k) || (c.province ?? '').includes(k))
  }, [cities, key])
  const exact = cities.find((c) => c.name === key)
  const totals = useMemo(() => ({ spots: cities.reduce((s, c) => s + c.attractions.length, 0), food: cities.reduce((s, c) => s + c.restaurants.length, 0) }), [cities])

  // 搜索框下面的联想：最多 6 座匹配的城市，没有同名城市时再加一行「用 AI 生成」
  const options = key ? filtered.slice(0, 6) : []
  const showAi = FEATURES.aiCity && Boolean(key) && !exact
  const optionCount = options.length + (showAi ? 1 : 0)
  const pick = (i: number) => {
    setOpen(false)
    if (i < options.length) onSelectCity(options[i])
    else if (showAi) onAiCity(key)
  }

  // 点到搜索框外面就收起联想
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!searchRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-4 sm:px-6 sm:pt-6">
      {/* 首屏：暮色天空。背景单独放在一层里裁圆角，联想列表才能伸到首屏外面 */}
      <section className="relative rounded-[2rem] text-white shadow-float sm:rounded-[2.5rem]">
        <div className="tj-hero-sky tj-grain" aria-hidden>
          <div className="tj-hero-stars" />
          <div className="tj-hero-rays" />
          <div className="tj-hero-sun" />
          <Ridges />
          <div className="tj-hero-vignette" />
        </div>

        <div className="relative mx-auto flex max-w-3xl flex-col items-center px-5 pb-48 pt-12 text-center sm:px-10 sm:pb-56 sm:pt-20">
          <span className="tj-glass-chip tj-rise inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium tracking-wide text-white/90" style={stagger(0)}>
            <Compass size={13} /> 改得动的旅行行程
          </span>
          <h1 className="tj-rise mt-6 text-[2.125rem] font-extrabold leading-[1.15] tracking-tight sm:text-6xl sm:leading-[1.1]" style={stagger(1)}>
            计划赶不上变化，
            <br />
            行程<span className="bg-[linear-gradient(95deg,#ffd9a8_0%,#ff9d76_45%,#ffc48f_100%)] bg-clip-text text-transparent">改一下就好</span>
          </h1>
          {/* 首屏只留一句话；三档、预案、改动代价的细节在下面「三步」里讲 */}
          <p className="tj-rise mt-5 max-w-xl text-balance text-[15px] leading-relaxed text-white/75 sm:text-lg" style={stagger(2)}>
            先说清哪些必去、哪些可以放弃，路上出了状况，只改受影响的那一段。
          </p>

          <div ref={searchRef} className="tj-rise relative z-30 mt-9 w-full max-w-xl" style={stagger(3)}>
            <form
              className="tj-glass flex h-14 items-center gap-2 rounded-full pl-5 pr-1.5 transition-shadow duration-300 focus-within:shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_0_0_4px_rgba(255,255,255,0.14),0_24px_48px_-24px_rgba(0,0,0,0.7)] sm:h-16 sm:pl-6 sm:pr-2"
              onSubmit={(e) => {
                e.preventDefault()
                setOpen(false)
                if (active >= 0 && active < optionCount) pick(active)
                else if (exact) onSelectCity(exact)
                else if (filtered.length === 1) onSelectCity(filtered[0])
                else if (key && FEATURES.aiCity) onAiCity(key)
              }}
            >
              <Search size={18} className="shrink-0 text-white/70" />
              <input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value)
                  setActive(-1)
                  setOpen(true)
                }}
                onFocus={() => setOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setOpen(false)
                  if (!optionCount) return
                  if (e.key === 'ArrowDown') {
                    e.preventDefault()
                    setOpen(true)
                    setActive((a) => (a + 1) % optionCount)
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault()
                    setOpen(true)
                    setActive((a) => (a <= 0 ? optionCount - 1 : a - 1))
                  }
                }}
                placeholder="想去哪儿？试试 北京 / 成都 / 西安…"
                aria-label="搜索目的地"
                role="combobox"
                aria-expanded={open && Boolean(key)}
                aria-controls="tj-city-options"
                autoComplete="off"
                className="h-full w-full min-w-0 text-ellipsis bg-transparent text-base text-white outline-none placeholder:text-white/50 focus-visible:shadow-none"
              />
              <Button type="submit" size="md" className="h-11 shrink-0 px-4 sm:h-12 sm:px-6 sm:text-[15px]" aria-label="开始规划">
                <span className="hidden sm:inline">开始规划</span> <ArrowRight size={18} />
              </Button>
            </form>

            {open && key && (
              <div id="tj-city-options" role="listbox" className="tj-pop absolute inset-x-0 top-full mt-2.5 overflow-hidden rounded-3xl border border-white/70 bg-white/92 p-1.5 text-left text-ink shadow-float backdrop-blur-2xl">
                {options.map((c, i) => (
                  <button
                    key={c.id}
                    type="button"
                    role="option"
                    aria-selected={active === i}
                    onMouseEnter={() => setActive(i)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => pick(i)}
                    className={`flex w-full items-center gap-3 rounded-[1.1rem] px-2.5 py-2 text-left transition-colors ${active === i ? 'bg-ink/[0.06]' : ''}`}
                  >
                    <span className="tj-poster flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg" style={posterVars(c)}>
                      {c.emoji}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span className="font-semibold">{c.name}</span>
                        <span className="truncate text-[11px] uppercase tracking-[0.18em] text-muted">{c.nameEn}</span>
                      </span>
                      <span className="block truncate text-xs text-muted">{c.tagline}</span>
                    </span>
                    <ArrowUpRight size={16} className={`shrink-0 transition ${active === i ? 'text-ink' : 'text-muted/50'}`} />
                  </button>
                ))}
                {showAi && (
                  <button
                    type="button"
                    role="option"
                    aria-selected={active === options.length}
                    onMouseEnter={() => setActive(options.length)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => pick(options.length)}
                    className={`flex w-full items-center gap-3 rounded-[1.1rem] px-2.5 py-2 text-left transition-colors ${active === options.length ? 'bg-brand-soft' : ''}`}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                      <Sparkles size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">用 AI 生成「{key}」</span>
                      <span className="block truncate text-xs text-muted">{hasApiKey ? '约 1-3 分钟，之后和内置城市一样规划' : '需要先在设置里填 Anthropic API Key'}</span>
                    </span>
                    <ArrowUpRight size={16} className={`shrink-0 transition ${active === options.length ? 'text-brand' : 'text-muted/50'}`} />
                  </button>
                )}
                {optionCount === 0 && <div className="px-3 py-3 text-sm text-muted">还没有「{key}」，目前内置 {cities.length} 座城市</div>}
                {optionCount > 0 && (
                  <div className="mt-1 hidden items-center justify-end gap-3 border-t border-ink/[0.06] px-3 pb-1 pt-2 text-[11px] text-muted sm:flex">
                    <span><Kbd>↑</Kbd> <Kbd>↓</Kbd> 选择</span>
                    <span><Kbd>Enter</Kbd> 打开</span>
                    <span><Kbd>Esc</Kbd> 收起</span>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="tj-rise mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-white/85" style={stagger(4)}>
            <span className="mr-0.5 text-white/55">热门</span>
            {cities.slice(0, 6).map((c) => (
              <button key={c.id} type="button" onClick={() => onSelectCity(c)} className="tj-glass-chip rounded-full px-3 py-1.5">
                {c.emoji} {c.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 一行数字：居中对称，压在首屏和列表之间 */}
      <section className="tj-rise mx-auto mt-8 grid max-w-3xl grid-cols-4 divide-x divide-ink/[0.08] sm:mt-10" style={stagger(5)}>
        <Figure n={cities.length} label="座城市" />
        <Figure n={totals.spots} label="个景点" />
        <Figure n={totals.food} label="家餐厅" />
        <Figure n={5} label="类预案" />
      </section>

      {/* 没匹配到 */}
      {key && filtered.length === 0 && !FEATURES.aiCity && (
        <Card className="mt-8 p-5">
          <div className="font-bold text-ink">还没有「{key}」</div>
          <div className="mt-0.5 text-sm text-muted">目前内置 {cities.length} 座城市：{cities.map((c) => c.name).join('、')}。其他城市还没有数据。</div>
        </Card>
      )}
      {key && filtered.length === 0 && FEATURES.aiCity && (
        <Card className="mt-8 flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft">
            <Sparkles className="text-brand" />
          </div>
          <div className="flex-1">
            <div className="font-bold text-ink">还没有「{key}」的内置数据</div>
            <div className="mt-0.5 text-sm text-muted">
              {hasApiKey ? '可以用 AI 即时生成这座城市的景点与美食数据（约 1-3 分钟），之后就能像内置城市一样规划。' : '填入 Anthropic API Key 后，可以用 Claude 为任意城市生成数据。点击下方按钮开始。'}
            </div>
          </div>
          <Button onClick={() => onAiCity(key)}>
            <Sparkles size={16} /> 用 AI 生成「{key}」
          </Button>
        </Card>
      )}

      {/* 城市列表 */}
      <section className="mt-14 sm:mt-20">
        <Heading eyebrow="Destinations" title="选择目的地" sub={`${cities.length} 座城市，内置数据开箱即用${FEATURES.aiCity ? '，其他城市可用 AI 生成' : ''}`} />
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c, i) => (
            <CityCard key={c.id} index={i} city={c} onClick={() => onSelectCity(c)} onDelete={c.source === 'ai' ? () => onDeleteAiCity(c.id) : undefined} />
          ))}
          {FEATURES.aiCity && key && filtered.length > 0 && !exact && (
            <button
              type="button"
              onClick={() => onAiCity(key)}
              className="group flex min-h-56 flex-col items-center justify-center gap-3 rounded-[1.75rem] border-2 border-dashed border-ink/15 bg-white/50 p-5 text-center text-muted transition duration-300 hover:-translate-y-1 hover:border-brand/60 hover:bg-white hover:text-brand hover:shadow-lift"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink/[0.05] transition group-hover:bg-brand-soft">
                <Sparkles />
              </span>
              <div className="text-sm font-medium">用 AI 生成「{key}」</div>
            </button>
          )}
        </div>
      </section>

      {/* 我的行程 */}
      {savedPlans.length > 0 && (
        <section className="mt-16 sm:mt-20">
          <Heading eyebrow="Saved" title="我的行程" sub="保存在本机浏览器里" />
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {savedPlans
              .slice()
              .sort((a, b) => b.createdAt - a.createdAt)
              .map((p) => (
                <Card key={p.id} className="group flex items-center gap-3 p-3 pl-4 transition duration-300 hover:-translate-y-0.5 hover:shadow-lift">
                  <button type="button" onClick={() => onOpenPlan(p)} className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl text-left">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ink/[0.05] text-ink transition group-hover:bg-brand-soft group-hover:text-brand">
                      <Route size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-ink">{p.name}</span>
                      <span className="mt-0.5 block truncate text-xs text-muted">
                        {p.cityName} · {p.plan.days.length} 天 · {new Date(p.createdAt).toLocaleDateString('zh-CN')}
                      </span>
                    </span>
                    <ChevronRight size={16} className="shrink-0 text-muted/50 transition group-hover:translate-x-0.5 group-hover:text-ink" />
                  </button>
                  <button type="button" onClick={() => onDeletePlan(p.id)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-red-50 hover:text-red-600 active:scale-90" aria-label="删除">
                    <Trash2 size={16} />
                  </button>
                </Card>
              ))}
          </div>
        </section>
      )}

      {/* 怎么用 */}
      <section className="mt-16 sm:mt-24">
        <Heading eyebrow="How it works" title="三步，把变化算进行程里" />
        <div className="mt-8 grid gap-5 sm:grid-cols-3">
          {[
            { icon: <MapPinned size={20} />, tint: 'bg-brand-soft text-brand', t: '选城市，分三档', d: '必去的怎么改都保住，可放弃的时间不够先砍，没标的由途迹按兴趣和评分挑；然后排出每天的路线和用餐。' },
            { icon: <LifeBuoy size={20} />, tint: 'bg-teal-soft text-teal', t: '出发前看预案', d: '下雨、走不动了、某个点去不了、排队太久，各有方案和代价。下不下雨由你说了算，途迹不接天气数据。' },
            { icon: <Route size={20} />, tint: 'bg-xhs/10 text-xhs', t: '路上只改必要的', d: '走完一站点一下，之后的改动只重算没走的那一段；每次改动都告诉你代价，不满意可以撤销。' },
          ].map((s, i) => (
            <Card key={s.t} className="relative overflow-hidden p-6 transition duration-300 hover:-translate-y-1 hover:shadow-lift sm:p-7">
              <span className="pointer-events-none absolute -right-1 -top-5 select-none text-[6.5rem] font-extrabold leading-none tracking-tighter text-ink/[0.045]">0{i + 1}</span>
              <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${s.tint}`}>{s.icon}</div>
              <div className="mt-5 text-lg font-bold tracking-tight text-ink">{s.t}</div>
              <div className="mt-2 text-sm leading-relaxed text-muted">{s.d}</div>
            </Card>
          ))}
        </div>
      </section>
      <p className="mx-auto mt-12 max-w-2xl text-center text-xs leading-relaxed text-muted">
        <Clock3 size={12} className="-mt-0.5 mr-1 inline" />
        门票、营业时间和价格为编写时的参考值，出行前请以官方最新信息为准；路上的时间按直线距离估算，只看量级；美食评价为根据公开资料综合整理的参考。
      </p>
    </div>
  )
}

/** 首屏底部的三层山脊：越远越亮、越近越暗，太阳压在最远那层后面 */
function Ridges() {
  return (
    <svg className="absolute inset-x-0 bottom-0 h-[30%] min-h-36 w-full sm:h-[38%]" viewBox="0 0 1440 320" preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id="tj-ridge-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a8527a" />
          <stop offset="1" stopColor="#3a2152" />
        </linearGradient>
        <linearGradient id="tj-ridge-mid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4b2a5e" />
          <stop offset="1" stopColor="#1c1638" />
        </linearGradient>
        <linearGradient id="tj-ridge-near" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a1532" />
          <stop offset="1" stopColor="#090a18" />
        </linearGradient>
      </defs>
      <path fill="url(#tj-ridge-far)" d="M0,196 L70,176 L150,198 L240,142 L320,180 L410,118 L470,150 L560,96 L640,150 L720,128 L800,164 L890,104 L980,160 L1060,122 L1150,176 L1240,134 L1330,172 L1440,146 L1440,320 L0,320 Z" />
      <path fill="url(#tj-ridge-mid)" d="M0,246 L110,214 L210,240 L330,190 L450,236 L580,184 L700,232 L830,198 L960,242 L1090,202 L1220,244 L1330,214 L1440,238 L1440,320 L0,320 Z" />
      <path fill="url(#tj-ridge-near)" d="M0,290 C150,262 300,296 470,276 C650,256 770,298 950,280 C1130,262 1270,298 1440,274 L1440,320 L0,320 Z" />
    </svg>
  )
}

function Heading({ eyebrow, title, sub }: { eyebrow: string; title: string; sub?: string }) {
  return (
    <div className="text-center">
      <div className="text-[11px] font-semibold uppercase tracking-[0.32em] text-brand">{eyebrow}</div>
      <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-ink sm:text-[2rem]">{title}</h2>
      {sub && <p className="mt-2 text-sm text-muted">{sub}</p>}
    </div>
  )
}

function Figure({ n, label }: { n: number; label: string }) {
  return (
    <div className="px-2 text-center">
      <div className="text-2xl font-extrabold tabular-nums tracking-tight text-ink sm:text-4xl">{n}</div>
      <div className="mt-1 text-[11px] text-muted sm:text-xs">{label}</div>
    </div>
  )
}

function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded-md border border-ink/10 bg-white px-1.5 py-0.5 font-sans text-[10px] text-ink/70 shadow-[0_1px_0_rgba(23,25,30,0.08)]">{children}</kbd>
}

function CityCard({ city, index, onClick, onDelete }: { city: City; index: number; onClick: () => void; onDelete?: () => void }) {
  const must = city.attractions.filter((a) => a.mustSee).length
  return (
    <div className="tj-rise group relative" style={stagger(Math.min(index, 8))}>
      <button
        type="button"
        onClick={onClick}
        className="tj-poster tj-grain tj-shine block w-full rounded-[1.75rem] text-left text-white shadow-card transition duration-500 ease-out hover:-translate-y-1.5 hover:shadow-float active:scale-[0.985]"
        style={posterVars(city)}
      >
        <span className="tj-poster-mark text-[5.5rem]" aria-hidden>
          {city.nameEn}
        </span>
        <div className="relative z-[2] flex h-60 flex-col justify-between p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-medium uppercase tracking-[0.3em] text-white/75">{city.nameEn}</span>
              {city.source === 'ai' && (
                <span className="tj-glass-chip inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium">
                  <Sparkles size={10} /> AI 生成
                </span>
              )}
            </div>
            <span className="tj-glass-chip flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-2xl transition duration-500 ease-out group-hover:-rotate-6 group-hover:scale-110">{city.emoji}</span>
          </div>
          <div>
            <div className="text-[1.75rem] font-extrabold leading-tight tracking-tight drop-shadow-sm">{city.name}</div>
            <div className="mt-1 line-clamp-1 text-[13px] text-white/85">{city.tagline}</div>
            <div className="mt-4 flex items-center gap-3 border-t border-white/20 pt-3 text-xs text-white/85">
              <span className="inline-flex items-center gap-1"><MapPin size={13} /> {city.attractions.length} 景点</span>
              <span className="inline-flex items-center gap-1"><Utensils size={13} /> {city.restaurants.length} 美食</span>
              <span className="inline-flex items-center gap-1"><Star size={13} /> {must} 经典</span>
              <span className="tj-glass-chip ml-auto rounded-full px-2.5 py-1 text-[11px] font-medium">{city.suggestedDays}</span>
            </div>
          </div>
        </div>
      </button>
      {onDelete && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onDelete()
          }}
          className="tj-glass-chip absolute right-[4.75rem] top-5 z-[3] flex h-11 w-11 items-center justify-center rounded-2xl text-white opacity-0 transition hover:!bg-red-500/80 focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
          aria-label="删除 AI 城市"
        >
          <Trash2 size={16} />
        </button>
      )}
    </div>
  )
}
