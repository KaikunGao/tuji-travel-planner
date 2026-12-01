import { X } from 'lucide-react'
import { useEffect, type ReactNode, type ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'teal'
type Size = 'sm' | 'md' | 'lg'

// 主按钮：上亮下深的渐变 + 顶部一条内高光 + 同色的柔和投影，看起来是「鼓起来」的；按下去整体缩一点
const VARIANT: Record<Variant, string> = {
  primary:
    'bg-[linear-gradient(180deg,#f47358_0%,#e04a32_100%)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_1px_2px_rgba(201,65,43,0.35),0_10px_22px_-10px_rgba(224,74,50,0.7)] hover:brightness-[1.06] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_1px_2px_rgba(201,65,43,0.35),0_14px_28px_-10px_rgba(224,74,50,0.8)]',
  teal: 'bg-[linear-gradient(180deg,#2a8690_0%,#1f6f78_100%)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_8px_18px_-10px_rgba(31,111,120,0.7)] hover:brightness-[1.07]',
  secondary: 'bg-white text-ink shadow-[0_0_0_1px_rgba(23,25,30,0.08),0_1px_2px_rgba(23,25,30,0.05)] hover:bg-paper hover:shadow-[0_0_0_1px_rgba(23,25,30,0.16),0_4px_10px_-4px_rgba(23,25,30,0.14)]',
  ghost: 'bg-transparent text-muted hover:text-ink hover:bg-ink/[0.06]',
  danger: 'bg-white text-red-600 shadow-[0_0_0_1px_rgba(220,38,38,0.25)] hover:bg-red-50',
}
const SIZE: Record<Size, string> = {
  sm: 'h-8 px-3.5 text-xs rounded-full gap-1',
  md: 'h-10 px-5 text-sm rounded-full gap-1.5',
  lg: 'h-12 px-7 text-base rounded-full gap-2',
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center whitespace-nowrap font-medium transition-[background-color,box-shadow,filter,transform,color] duration-200 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 select-none ${VARIANT[variant]} ${SIZE[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

export function Chip({
  active,
  onClick,
  children,
  className = '',
  title,
}: {
  active?: boolean
  onClick?: () => void
  children: ReactNode
  className?: string
  title?: string
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm transition-[background-color,border-color,box-shadow,transform,color] duration-200 ease-out select-none ${
        active ? 'border-brand/50 bg-brand-soft text-brand-dark font-medium shadow-[0_4px_12px_-6px_rgba(232,85,61,0.5)]' : 'border-line bg-white text-ink hover:border-ink/25 hover:bg-paper'
      } ${onClick ? 'cursor-pointer active:scale-[0.96]' : 'cursor-default'} ${className}`}
    >
      {children}
    </button>
  )
}

type Tone = 'brand' | 'teal' | 'muted' | 'xhs' | 'warn' | 'green' | 'gold'
const TONE: Record<Tone, string> = {
  brand: 'bg-brand-soft text-brand-dark',
  teal: 'bg-teal-soft text-teal',
  muted: 'bg-ink/5 text-muted',
  xhs: 'bg-xhs/10 text-xhs',
  warn: 'bg-amber-100 text-amber-800',
  green: 'bg-emerald-100 text-emerald-800',
  gold: 'bg-yellow-100 text-yellow-800',
}

export function Badge({ children, tone = 'muted', className = '' }: { children: ReactNode; tone?: Tone; className?: string }) {
  return <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-medium leading-4 ${TONE[tone]} ${className}`}>{children}</span>
}

export function Card({ children, className = '', id, onClick }: { children: ReactNode; className?: string; id?: string; onClick?: () => void }) {
  return (
    <div id={id} onClick={onClick} className={`rounded-3xl border border-ink/[0.05] bg-white shadow-card ${className}`}>
      {children}
    </div>
  )
}

export function Stars({ rating, size = 'sm', showNumber = true }: { rating: number; size?: 'sm' | 'xs'; showNumber?: boolean }) {
  const full = Math.floor(rating)
  const half = rating - full >= 0.5
  return (
    <span className={`inline-flex items-center gap-0.5 text-amber-500 ${size === 'xs' ? 'text-[11px]' : 'text-xs'}`} title={`${rating} 分`}>
      <span className="tracking-tight" aria-hidden>
        {'★'.repeat(full)}
        {half ? '☆' : ''}
        <span className="text-line">{'★'.repeat(Math.max(0, 5 - full - (half ? 1 : 0)))}</span>
      </span>
      {showNumber && <span className="ml-0.5 font-semibold text-ink">{rating.toFixed(1)}</span>}
    </span>
  )
}

export function SectionTitle({ title, sub, right, className = '' }: { title: ReactNode; sub?: ReactNode; right?: ReactNode; className?: string }) {
  return (
    <div className={`flex items-end justify-between gap-3 ${className}`}>
      <div>
        <h2 className="text-xl font-bold tracking-tight text-ink">{title}</h2>
        {sub && <p className="mt-1 text-sm leading-relaxed text-muted">{sub}</p>}
      </div>
      {right}
    </div>
  )
}

export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean
  onClose: () => void
  title?: ReactNode
  children: ReactNode
  wide?: boolean
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="tj-overlay fixed inset-0 z-[1000] flex items-end justify-center bg-ink/35 p-0 backdrop-blur-md sm:items-center sm:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        className={`tj-modal tj-scroll max-h-[92vh] w-full overflow-y-auto rounded-t-[2rem] bg-paper shadow-float sm:rounded-[2rem] ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tj-frost sticky top-0 z-10 border-b border-ink/[0.06] px-5 pb-3 pt-2 sm:px-6 sm:pt-4">
          {/* 手机上是从底部滑上来的面板，顶上给一个小横条 */}
          <div className="mx-auto mb-2 h-1 w-9 rounded-full bg-ink/15 sm:hidden" />
          <div className="flex items-center justify-between gap-3">
            <div className="text-base font-bold tracking-tight text-ink">{title}</div>
            <button type="button" onClick={onClose} className="-mr-1 flex h-8 w-8 items-center justify-center rounded-full bg-ink/[0.06] text-muted transition hover:bg-ink/10 hover:text-ink active:scale-90" aria-label="关闭">
              <X size={16} />
            </button>
          </div>
        </div>
        <div className="p-5 sm:p-6">{children}</div>
      </div>
    </div>
  )
}

export function EmptyState({ emoji, title, desc, action }: { emoji: string; title: string; desc?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-ink/15 bg-white/60 px-6 py-12 text-center">
      <div className="text-4xl">{emoji}</div>
      <div className="mt-3 font-semibold text-ink">{title}</div>
      {desc && <div className="mt-1 max-w-sm text-sm text-muted">{desc}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
