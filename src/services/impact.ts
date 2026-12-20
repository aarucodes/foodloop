import type { AppState, Source } from '../types'

/** Editable on the impact page. These are planning assumptions, not measurements. */
export interface Assumptions {
  kgPerMeal: number
  co2PerKg: number
}

/**
 * Starting points only; check both against a primary source before quoting results.
 * CO2e: the FAO's Food Wastage Footprint (2013) puts food wastage at about 3.3 Gt CO2e
 * a year against about 1.3 Gt of edible food wasted, which is roughly 2.5 kg per kg.
 * Meals: 0.42 kg per meal is a convention used in food redistribution.
 */
export const DEFAULT_ASSUMPTIONS: Assumptions = { kgPerMeal: 0.42, co2PerKg: 2.5 }

export interface Impact {
  studentsKg: number
  ngosKg: number
  lostKg: number
  /** Reserved or in transit. Not counted as rescued until handed over or served. */
  pendingKg: number
  revenue: number
  savings: number
  peopleServed: number
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

export function todayImpact(s: AppState, source?: Source): Impact {
  const inScope = (x: { source: Source }) => !source || x.source === source
  const lines = (...statuses: string[]) =>
    s.orders.filter((o) => inScope(o) && statuses.includes(o.status)).flatMap((o) => o.lines)
  const gifts = (...statuses: string[]) => s.donations.filter((d) => inScope(d) && statuses.includes(d.status))

  const sold = lines('collected')
  const served = gifts('distributed')
  return {
    studentsKg: sum(sold.map((l) => l.kg)),
    ngosKg: sum(served.map((d) => d.kg)),
    lostKg: sum(s.losses.filter(inScope).map((l) => l.kg)),
    pendingKg:
      sum(lines('placed', 'ready').map((l) => l.kg)) +
      sum(gifts('offered', 'accepted', 'collected').map((d) => d.kg)),
    revenue: sum(sold.map((l) => l.price * l.qty)),
    savings: sum(sold.map((l) => (l.mrp - l.price) * l.qty)),
    peopleServed: sum(served.map((d) => d.peopleServed ?? 0)),
  }
}

/** Share of resolved food that was rescued. Null until something has resolved. */
export function rescueRate(i: { studentsKg: number; ngosKg: number; lostKg: number }): number | null {
  const total = i.studentsKg + i.ngosKg + i.lostKg
  return total > 0 ? (i.studentsKg + i.ngosKg) / total : null
}
