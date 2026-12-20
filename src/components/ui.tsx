import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import {
  Apple, Croissant, Drumstick, Leaf, Milk, Minus, Package, Plus, Salad, Sandwich, Soup, Wheat, X, type LucideIcon,
} from 'lucide-react'
import type { Diet, FoodIcon } from '../types'

const VARIANTS = {
  primary: 'bg-brand text-white hover:bg-brand-dark',
  secondary: 'border border-line bg-surface text-ink hover:bg-canvas',
  ghost: 'text-muted hover:bg-canvas hover:text-ink',
  danger: 'border border-line bg-surface text-danger hover:bg-canvas',
}

export function Button({
  variant = 'secondary', className = '', ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold whitespace-nowrap transition-colors disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}

const TONES = {
  neutral: 'bg-canvas text-muted',
  brand: 'bg-brand-soft text-brand-dark',
  ngo: 'bg-ngo-soft text-ngo',
  warn: 'bg-warn-soft text-warn',
}

export function Tag({ tone = 'neutral', children }: { tone?: keyof typeof TONES; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${TONES[tone]}`}>{children}</span>
}

export function PageHead({ title, sub, children }: { title: string; sub: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl tracking-tight">{title}</h1>
        <p className="mt-1 max-w-2xl text-muted">{sub}</p>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

export function Section({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-lg">
        {title}
        {count !== undefined && <span className="ml-2 font-sans text-sm font-medium text-muted">{count}</span>}
      </h2>
      {children}
    </section>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">{children}</p>
}

export function Stats({ items }: { items: { label: string; value: string; note?: string }[] }) {
  return (
    <dl className="panel mb-8 grid grid-cols-2 gap-x-6 gap-y-5 p-5 lg:grid-cols-4">
      {items.map((i) => (
        <div key={i.label} className="flex flex-col">
          <dt className="text-sm text-muted">{i.label}</dt>
          <dd className="mt-1 text-2xl font-semibold">{i.value}</dd>
          {i.note && <dd className="text-xs text-muted">{i.note}</dd>}
        </div>
      ))}
    </dl>
  )
}

export function Segmented<T extends string>({
  label, value, options, onChange,
}: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-lg border border-line bg-surface p-0.5">
      {options.map((o) => (
        <button
          key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}
          className={`min-h-9 rounded-md px-3 text-sm font-medium whitespace-nowrap ${o.value === value ? 'bg-ink text-white' : 'text-muted hover:text-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Stepper({ value, max, label, onChange }: { value: number; max: number; label: string; onChange: (n: number) => void }) {
  const btn = 'grid size-9 place-items-center rounded-md hover:bg-canvas disabled:opacity-40'
  return (
    <div className="inline-flex items-center rounded-lg border border-line bg-surface">
      <button type="button" className={btn} aria-label={`Remove one ${label}`} onClick={() => onChange(value - 1)}><Minus size={16} /></button>
      <span className="min-w-7 text-center text-sm font-semibold tabular-nums">{value}</span>
      <button type="button" className={btn} aria-label={`Add one ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)}><Plus size={16} /></button>
    </div>
  )
}

/** Native modal: focus trapping, Escape and inertness come from the browser. */
export function Dialog({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref} aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}
      className={`m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] overflow-y-auto rounded-2xl bg-surface p-0 text-ink ${wide ? 'max-w-3xl' : 'max-w-lg'}`}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-surface px-5 py-3">
        <h2 id={id} className="text-xl">{title}</h2>
        <button type="button" aria-label="Close" onClick={onClose} className="grid size-10 shrink-0 place-items-center rounded-lg text-muted hover:bg-canvas"><X size={20} /></button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  )
}

const ICONS: Record<FoodIcon, LucideIcon> = {
  bowl: Soup, rice: Wheat, bread: Sandwich, croissant: Croissant, milk: Milk, leaf: Leaf, salad: Salad,
  drumstick: Drumstick, package: Package, fruit: Apple,
}

export function FoodTile({ icon, large }: { icon: FoodIcon; large?: boolean }) {
  const Icon = ICONS[icon]
  return (
    <span className={`grid shrink-0 place-items-center rounded-lg bg-brand-soft text-brand ${large ? 'size-14' : 'size-10'}`}>
      <Icon size={large ? 28 : 20} strokeWidth={1.75} aria-hidden />
    </span>
  )
}

const DIET: Record<Diet, { label: string; color: string }> = {
  veg: { label: 'Veg', color: '#1c7040' },
  egg: { label: 'Contains egg', color: '#b7791f' },
  nonveg: { label: 'Non-veg', color: '#8c2f1b' },
}

/** The square-and-dot mark used on Indian food packaging, always with its text label. */
export function DietMark({ diet }: { diet: Diet }) {
  const d = DIET[diet]
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
      <svg viewBox="0 0 14 14" className="size-3.5" aria-hidden>
        <rect x="1" y="1" width="12" height="12" rx="1" fill="none" stroke={d.color} strokeWidth="1.5" />
        {diet === 'nonveg' ? <path d="M7 3.8 10.4 10H3.6Z" fill={d.color} /> : <circle cx="7" cy="7" r="3" fill={d.color} />}
      </svg>
      {d.label}
    </span>
  )
}
