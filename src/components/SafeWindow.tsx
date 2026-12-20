import { Clock } from 'lucide-react'
import type { SimTime } from '../types'
import { duration } from '../services/time'

interface Props {
  now: SimTime
  from: SimTime
  until: SimTime
  /** The deadline that matters to this viewer. */
  deadline: SimTime
  verb: string
  /** Optional tick, e.g. when unsold food goes to NGOs. */
  marker?: { at: SimTime; label: string }
}

/** How much safe life is left. The bar drains left to right as the simulated clock moves. */
export function SafeWindow({ now, from, until, deadline, verb, marker }: Props) {
  const span = Math.max(1, until - from)
  const pct = (t: SimTime) => Math.min(100, Math.max(0, ((t - from) / span) * 100))
  const left = deadline - now
  const urgent = left <= 60
  return (
    <div>
      <p className={`mb-1.5 flex items-center gap-1.5 text-xs font-medium ${urgent ? 'text-warn' : 'text-muted'}`}>
        <Clock size="0.8125rem" aria-hidden />
        {left > 0 ? `${verb} ${duration(left)}` : 'Window closed'}
      </p>
      <div className="relative h-1.5 rounded-full bg-line" aria-hidden>
        <div className={`absolute inset-y-0 right-0 rounded-full ${urgent ? 'bg-warn' : 'bg-ink/70'}`} style={{ left: `${pct(now)}%` }} />
        {marker && marker.at > now && (
          <div title={marker.label} className="absolute -inset-y-1 w-1 rounded-full border border-surface bg-ngo" style={{ left: `${pct(marker.at)}%` }} />
        )}
      </div>
    </div>
  )
}
