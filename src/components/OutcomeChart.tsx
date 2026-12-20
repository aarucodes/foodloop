import { useState } from 'react'
import type { DayImpact } from '../types'

const SERIES = [
  { key: 'students', label: 'Sold to students', fill: 'var(--color-student)' },
  { key: 'ngos', label: 'Served by NGOs', fill: 'var(--color-ngo)' },
  { key: 'lost', label: 'Lost', fill: 'var(--color-lost)' },
] as const

/** Plot and label heights in rem, so the chart scales with the page. */
const PLOT = 14
const AXIS = 1.75

/** Stacked daily outcomes in kg, with hover and keyboard detail and a table view. */
export function OutcomeChart({ days }: { days: DayImpact[] }) {
  const [active, setActive] = useState<number | null>(null)
  const [table, setTable] = useState(false)
  const total = (d: DayImpact) => d.students + d.ngos + d.lost
  const top = Math.ceil(Math.max(20, ...days.map(total)) / 20) * 20
  const ticks = [0, top / 2, top]
  const shown = active === null ? null : days[active]

  return (
    <figure className="panel p-5">
      <figcaption className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {SERIES.map((s) => <li key={s.key} className="flex items-center gap-2"><span className="size-2.5 rounded-sm" style={{ background: s.fill }} />{s.label}</li>)}
        </ul>
        <button type="button" onClick={() => setTable(!table)} className="min-h-9 text-sm font-semibold text-brand underline">{table ? 'Show chart' : 'Show table'}</button>
      </figcaption>

      {table ? (
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-96 text-sm tabular-nums">
            <thead className="text-left text-muted"><tr><th className="py-2 font-medium">Day</th>{SERIES.map((s) => <th key={s.key} className="py-2 text-right font-medium">{s.label} (kg)</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {days.map((d) => <tr key={d.label}><td className="py-1.5">{d.label}</td>{SERIES.map((s) => <td key={s.key} className="py-1.5 text-right">{d[s.key].toFixed(1)}</td>)}</tr>)}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          <p className="mb-2 min-h-5 text-sm text-muted" aria-live="polite">
            {shown ? <><strong className="font-semibold text-ink">{shown.label}</strong>: {SERIES.map((s) => `${s.label.toLowerCase()} ${shown[s.key].toFixed(1)} kg`).join(', ')}</> : 'Kilograms per day. Earlier days are simulated history. Hover or tap a day for detail.'}
          </p>
          <div className="relative flex" style={{ height: `${PLOT + AXIS + 0.5}rem` }}>
            <div className="relative w-10 shrink-0 text-xs text-muted tabular-nums" aria-hidden>
              {ticks.map((t) => <span key={t} className="absolute right-2 translate-y-1/2" style={{ bottom: `${AXIS + (t / top) * PLOT}rem` }}>{t}</span>)}
            </div>
            <div className="relative flex-1">
              {ticks.map((t) => <div key={t} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${AXIS + (t / top) * PLOT}rem` }} aria-hidden />)}
              <div className="absolute inset-0 flex" onMouseLeave={() => setActive(null)}>
                {days.map((d, i) => (
                  <button
                    key={d.label} type="button" onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)} onClick={() => setActive(i)}
                    aria-label={`${d.label}: ${SERIES.map((s) => `${s.label} ${d[s.key].toFixed(1)} kg`).join(', ')}`}
                    className={`flex h-full min-w-0 flex-1 flex-col justify-end rounded ${active === i ? 'bg-ink/5' : ''}`}
                  >
                    <span className="mx-auto flex w-3/5 max-w-6 flex-col-reverse gap-0.5">
                      {SERIES.filter((s) => d[s.key] > 0).map((s, n, all) => (
                        <span key={s.key} className={n === all.length - 1 ? 'rounded-t' : ''} style={{ background: s.fill, height: `max(1px, calc(${(d[s.key] / top) * PLOT}rem - ${n ? 2 : 0}px))` }} />
                      ))}
                    </span>
                    <span className={`h-7 pt-1.5 text-center text-xs whitespace-nowrap ${i === days.length - 1 ? 'font-semibold text-ink' : 'text-muted'}`}>
                      {i === days.length - 1 || i === 0 || i === 7 ? d.label : ''}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </figure>
  )
}
