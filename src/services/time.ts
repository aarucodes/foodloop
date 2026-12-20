import type { SimTime } from '../types'

export const DAY = 1440

export function clock(t: SimTime): string {
  const m = ((Math.round(t) % DAY) + DAY) % DAY
  const h = Math.floor(m / 60)
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}

/** Clock time, with a day prefix when it isn't the same simulated day as `now`. */
export function when(t: SimTime, now: SimTime): string {
  const days = Math.floor(t / DAY) - Math.floor(now / DAY)
  if (days === 0) return clock(t)
  if (days === 1) return `tomorrow ${clock(t)}`
  if (days === -1) return `yesterday ${clock(t)}`
  return days > 0 ? `in ${days} days` : `${-days} days ago`
}

export function duration(minutes: number): string {
  const m = Math.max(0, Math.round(minutes))
  if (m < 60) return `${m} min`
  if (m < DAY) return m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${Math.floor(m / 60)} h`
  const hours = Math.floor((m % DAY) / 60)
  return hours ? `${Math.floor(m / DAY)} d ${hours} h` : `${Math.floor(m / DAY)} d`
}
