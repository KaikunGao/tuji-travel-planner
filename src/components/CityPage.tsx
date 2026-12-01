import { ArrowLeft, ArrowRight, Ban, Scissors, Star } from 'lucide-react'
import { useMemo, useState, type CSSProperties } from 'react'
import type { City, PlanParams } from '../types'
import type { TileSource } from '../lib/storage'
import { INTEREST_EMOJI, formatDuration } from '../lib/format'
import { isSuburb, tierOf, withTier } from '../lib/planner'
import { MapView } from './MapView'
import { PlanForm } from './PlanForm'
import { Badge, Button, Card, SectionTitle, Stars } from './ui'

export function CityPage({
  city,
  params,
  onChangeParams,
  onGenerate,
  onBack,
  tileSource,
  amapKey,
}: {
  city: City
  params: PlanParams
  onChangeParams: (p: PlanParams) => void
  onGenerate: () => void
  onBack: () => void
  tileSource: TileSource
  amapKey?: string
}) {
  const must = useMemo(() => new Set(params.mustInclude), [params.mustInclude])
  const excluded = useMemo(() => new Set(params.exclude), [params.exclude])
  const [focus, setFocus] = useState<string | null>(null)

  // 三档：再点一次已选中的档位 = 回到「可选」
  const toggleTier = (id: string, tier: 'must' | 'droppable') => onChangeParams(withTier(params, id, tierOf(params, id) === tier ? 'optional' : tier))
  const toggleExclude = (id: string) =>
    onChangeParams({
      ...withTier(params, id, 'optional'),
      exclude: excluded.has(id) ? params.exclude.filter((x) => x !== id) : [...params.exclude, id],
    })

  const sorted = useMemo(
    () => [...city.attractions].sort((a, b) => Number(isSuburb(a, city)) - Number(isSuburb(b, city)) || Number(b.mustSee) - Number(a.mustSee) || b.rating - a.rating),
    [city],
  )

  return (
    <div className="mx-auto max-w-6xl px-4 pb-32 pt-4 sm:px-6 lg:pb-20">
      <button type="button" onClick={onBack} className="-ml-2 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm text-muted transition hover:bg-ink/[0.06] hover:text-ink active:scale-95">
        <ArrowLeft size={16} /> 换个城市
      </button>

      {/* 头图：城市自己的两色渐变，叠主光、暗角和颗粒，背后压一行大字 */}
      <section className="tj-poster tj-grain mt-3 rounded-[2rem] text-white shadow-lift" style={{ '--g0': city.gradient[0], '--g1': city.gradient[1] } as CSSProperties}>
        <span className="tj-poster-mark !top-[2%] text-[6rem] sm:!top-[8%] sm:text-[11rem]" aria-hidden>
          {city.nameEn}
        </span>
        <div className="relative z-[2] flex flex-col gap-6 px-6 pb-7 pt-10 sm:flex-row sm:items-end sm:justify-between sm:px-10 sm:pb-9 sm:pt-16">
          <div className="tj-rise">
            <div className="text-[11px] font-medium uppercase tracking-[0.34em] text-white/75">{city.nameEn}</div>
            <h1 className="mt-2 flex items-center gap-3 text-4xl font-extrabold tracking-tight drop-shadow-sm sm:text-5xl">
              <span className="tj-glass-chip flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-3xl sm:h-16 sm:w-16 sm:text-4xl">{city.emoji}</span>
              {city.name}
            </h1>
            <p className="mt-3 text-white/85 sm:text-lg">{city.tagline}</p>
          </div>
          <div className="tj-rise flex flex-wrap gap-2.5 text-sm" style={{ '--i': 2 } as CSSProperties}>
            <div className="tj-glass-chip rounded-2xl px-4 py-2.5">
              <div className="text-[11px] text-white/65">建议天数</div>
              <div className="mt-0.5 font-bold">{city.suggestedDays}</div>
            </div>
            <div className="tj-glass-chip max-w-[16rem] rounded-2xl px-4 py-2.5">
              <div className="text-[11px] text-white/65">最佳季节</div>
              <div className="mt-0.5 font-bold leading-snug">{city.bestSeason.split(/[；;，,]/)[0]}</div>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[380px_1fr]">
        {/* 表单 */}
        <Card className="h-fit p-5 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto tj-scroll">
          <SectionTitle title="行程偏好" sub="都可以之后再调" className="mb-5" />
          <PlanForm city={city} value={params} onChange={onChangeParams} onSubmit={onGenerate} amapKey={amapKey} />
        </Card>

        {/* 景点 */}
        <div className="flex flex-col gap-4">
          <Card className="relative h-64 overflow-hidden sm:h-80">
            <MapView
              city={city}
              tileSource={tileSource}
              mode="overview"
              mustInclude={must}
              excluded={excluded}
              selectedId={focus}
              onSelect={(id) => setFocus(id)}
              startPoint={params.startPoint ?? null}
              onMapClick={(p) => onChangeParams({ ...params, startPoint: { lat: p.lat, lng: p.lng, name: `地图选点（${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}）` } })}
            />
            <div className="tj-frost pointer-events-none absolute left-14 top-3 z-[500] rounded-full px-3 py-1.5 text-[11px] text-ink/70 shadow-card">
              {params.startPoint ? `🏠 出发点：${params.startPoint.name}` : '点击地图任意位置可设为每天的出发点'}
            </div>
          </Card>
          <SectionTitle
            title={`${city.attractions.length} 个景点`}
            sub="先分三档：★ 必去（硬约束，怎么改都保住）、✂ 可放弃（想去，但时间不够先砍它）、不点就是可选；⊘ 是不去"
            right={
              (params.mustInclude.length > 0 || (params.droppable?.length ?? 0) > 0 || params.exclude.length > 0) && (
                <Button variant="ghost" size="sm" onClick={() => onChangeParams({ ...params, mustInclude: [], droppable: [], exclude: [] })}>
                  重置选择
                </Button>
              )
            }
          />
          <div className="grid gap-3 sm:grid-cols-2">
            {sorted.map((a) => {
              const isMust = must.has(a.id)
              const isDrop = !isMust && tierOf(params, a.id) === 'droppable'
              const isEx = excluded.has(a.id)
              const sub = isSuburb(a, city)
              return (
                <div
                  key={a.id}
                  id={`spot-${a.id}`}
                  onMouseEnter={() => setFocus(a.id)}
                  className={`relative rounded-3xl border bg-white p-4 shadow-card transition duration-300 ease-out hover:-translate-y-0.5 hover:shadow-lift sm:p-5 ${isMust ? 'border-brand/70 ring-4 ring-brand/10' : isDrop ? 'border-dashed border-ink/35' : isEx ? 'border-ink/[0.05] opacity-55' : 'border-ink/[0.05]'} ${focus === a.id && !isMust ? 'ring-4 ring-teal/15' : ''}`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-paper text-xl">{INTEREST_EMOJI[a.category]}</div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <h3 className="font-bold leading-tight text-ink">{a.name}</h3>
                        {a.mustSee && <Badge tone="gold">经典</Badge>}
                        {sub && <Badge tone="teal">远郊</Badge>}
                        {a.needBooking && <Badge tone="warn">需预约</Badge>}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                        <Stars rating={a.rating} size="xs" />
                        <span>· {a.area}</span>
                        <span>· {formatDuration(a.duration)}</span>
                        <span>· {a.price ? `¥${a.price}` : '免费'}</span>
                      </div>
                      <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-ink/80">{a.description}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => toggleTier(a.id, 'must')}
                      className={`inline-flex h-8 items-center gap-1 rounded-full border px-3 text-xs font-medium transition duration-200 active:scale-95 ${isMust ? 'border-brand bg-brand text-white shadow-[0_6px_14px_-6px_rgba(232,85,61,0.7)]' : 'border-line text-ink hover:border-brand hover:text-brand'}`}
                    >
                      <Star size={13} fill={isMust ? 'currentColor' : 'none'} /> {isMust ? '已设必去' : '必去'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleTier(a.id, 'droppable')}
                      title="想去，但时间不够时先砍它"
                      className={`inline-flex h-8 items-center gap-1 rounded-full border px-3 text-xs font-medium transition duration-200 active:scale-95 ${isDrop ? 'border-ink/70 bg-ink/75 text-white' : 'border-line text-ink hover:border-ink/50'}`}
                    >
                      <Scissors size={13} /> {isDrop ? '已设可放弃' : '可放弃'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleExclude(a.id)}
                      className={`inline-flex h-8 items-center gap-1 rounded-full border px-3 text-xs font-medium transition duration-200 active:scale-95 ${isEx ? 'border-ink bg-ink text-white' : 'border-line text-muted hover:border-ink hover:text-ink'}`}
                    >
                      <Ban size={13} /> {isEx ? '已排除' : '不去'}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* 窄屏：表单很长，生成按钮固定在屏幕底部，随时能点 */}
      <div className="tj-frost no-print fixed inset-x-0 bottom-0 z-[700] border-t border-ink/[0.06] px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0 flex-1 text-xs leading-tight text-muted">
            <div className="truncate text-sm font-semibold text-ink">{city.name} {params.days} 日游</div>
            <div className="truncate">
              必去 {params.mustInclude.length} · 可放弃 {params.droppable?.length ?? 0} · 不去 {params.exclude.length}
            </div>
          </div>
          <Button size="lg" className="shrink-0 px-6" onClick={onGenerate}>
            生成行程 <ArrowRight size={18} />
          </Button>
        </div>
      </div>
    </div>
  )
}
