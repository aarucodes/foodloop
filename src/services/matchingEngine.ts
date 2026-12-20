/**
 * FoodLoop recovery engine.
 *
 * A transparent scoring model, not an LLM and not a trained model. Hard safety
 * constraints run first, then weighted scores. Every output carries the reasons
 * behind it so a partner can check or override the recommendation.
 *
 * All parameters below are prototype assumptions. Calibrate them against real
 * sell-through data, and have a food-safety expert set the buffers, before any pilot.
 */
import type {
  Category, Donation, GeoPoint, InventoryBatch, Ngo, Outlet, SimTime, Student, SurplusLot,
} from '../types'
import { clock, DAY, duration } from './time'

interface CategoryRule {
  /** Minutes of safe life a student must still have at the end of sale. */
  saleBuffer: number
  /** Minutes of safe life an NGO must still have when it arrives. */
  donateBuffer: number
  /** Window over which urgency ramps from 0 to 1. */
  urgencyWindow: number
  /** Expected units per hour at a 40% discount. */
  demandPerHour: number
}

export const RULES: Record<Category, CategoryRule> = {
  cooked: { saleBuffer: 30, donateBuffer: 75, urgencyWindow: 360, demandPerHour: 5 },
  bakery: { saleBuffer: 45, donateBuffer: 90, urgencyWindow: 600, demandPerHour: 3 },
  dairy: { saleBuffer: 360, donateBuffer: 600, urgencyWindow: 2 * DAY, demandPerHour: 4 },
  produce: { saleBuffer: 240, donateBuffer: 480, urgencyWindow: 2 * DAY, demandPerHour: 3 },
  packaged: { saleBuffer: DAY, donateBuffer: 2 * DAY, urgencyWindow: 5 * DAY, demandPerHour: 2 },
}

/** The engine never plans sales further ahead than this. */
const HORIZON_HOURS = 5
/** Plan on 80% of expected demand, so a slow evening does not strand food. */
const FORECAST_MARGIN = 0.8
/** Travel time reserved before the auto-donate cut-off. */
const TRAVEL_ALLOWANCE = 45
/** Smallest donation worth sending a volunteer for. */
export const MIN_PICKUP_KG = 1.5
const MAX_RADIUS_KM = 8

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n))

export const saleCutoff = (l: Pick<SurplusLot, 'category' | 'expiresAt'>): SimTime =>
  l.expiresAt - RULES[l.category].saleBuffer
export const donateCutoff = (l: Pick<SurplusLot, 'category' | 'expiresAt'>): SimTime =>
  l.expiresAt - RULES[l.category].donateBuffer - TRAVEL_ALLOWANCE
/**
 * When student sales are expected to end. With auto-donate on, unsold food leaves at the
 * NGO cut-off, so later hours must not be counted. Anything still listed after the cut-off
 * (too little for a pickup, or no NGO available) can sell until the sale cut-off.
 */
export const sellUntil = (l: Pick<SurplusLot, 'category' | 'expiresAt' | 'autoDonate'>, now: SimTime): SimTime =>
  l.autoDonate && now < donateCutoff(l) ? donateCutoff(l) : saleCutoff(l)
export const isBuyable = (l: SurplusLot, now: SimTime) =>
  l.status === 'listed' && l.remaining > 0 && now < saleCutoff(l)

/** Straight-line distance with a 1.3 road factor. A real build would use a routing API. */
export function distanceKm(a: GeoPoint, b: GeoPoint): number {
  const rad = Math.PI / 180
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h)) * 1.3
}

/** 10 minutes to dispatch, then roughly 15 km/h through city traffic. */
export const pickupEta = (km: number) => Math.round(10 + km * 4)

// ── Pricing and demand ───────────────────────────────────────────────────────

/** Demand multiplier: 1.0 at a 40% discount, higher as the price drops. */
const demandLift = (price: number, mrp: number) => 0.4 + 1.5 * clamp(1 - price / mrp)

export const demandPerHour = (lot: SurplusLot, price: number) =>
  RULES[lot.category].demandPerHour * demandLift(price, lot.mrp)

const hoursUntil = (end: SimTime, now: SimTime) => clamp((end - now) / 60, 0, HORIZON_HOURS)

/** Units expected to sell inside the eligible window, after the safety margin. */
export const forecastUnits = (lot: SurplusLot, price: number, now: SimTime) =>
  Math.floor(demandPerHour(lot, price) * hoursUntil(sellUntil(lot, now), now) * FORECAST_MARGIN)

export function suggestPrice(lot: SurplusLot, now: SimTime): number {
  const rule = RULES[lot.category]
  const urgency = 1 - clamp((saleCutoff(lot) - now) / rule.urgencyWindow)
  const baseline = rule.demandPerHour * Math.max(0.5, hoursUntil(saleCutoff(lot), now))
  const pressure = clamp(lot.remaining / baseline - 0.5)
  const discount = clamp(0.25 + 0.3 * urgency + 0.2 * pressure, 0, 0.7)
  const rounded = Math.round((lot.mrp * (1 - discount)) / 5) * 5
  return Math.min(lot.mrp, Math.max(lot.floorPrice, rounded))
}

// ── NGO matching ─────────────────────────────────────────────────────────────

const HOLDS_CAPACITY = new Set(['offered', 'accepted', 'collected', 'distributed'])

export const openCapacityKg = (ngo: Ngo, donations: Donation[]) =>
  Math.max(
    0,
    ngo.capacityKg -
      donations
        .filter((d) => d.ngoId === ngo.id && HOLDS_CAPACITY.has(d.status))
        .reduce((sum, d) => sum + d.kg, 0),
  )

export interface NgoMatch {
  ngo: Ngo
  km: number
  eta: number
  openKg: number
  score: number
  parts: { label: string; points: number; max: number }[]
  /** Why this NGO cannot take the lot. Null when eligible. */
  blockedBy: string | null
}

export function rankNgos(
  lot: SurplusLot, outlet: Outlet, ngos: Ngo[], donations: Donation[], now: SimTime,
): NgoMatch[] {
  const lotKg = Math.max(MIN_PICKUP_KG, lot.remaining * lot.unitKg)
  return ngos
    .map((ngo): NgoMatch => {
      const km = distanceKm(outlet.location, ngo.location)
      const eta = pickupEta(km)
      const openKg = openCapacityKg(ngo, donations)
      const slack = lot.expiresAt - RULES[lot.category].donateBuffer - (now + eta)

      const blockedBy =
        !ngo.accepting ? 'Not accepting donations right now'
        : lot.declinedBy.includes(ngo.id) ? 'Already declined this food'
        : ngo.vegOnly && lot.diet !== 'veg' ? 'Accepts vegetarian food only'
        : lot.storage === 'chilled' && !ngo.coldStorage ? 'No cold storage for chilled food'
        : openKg < MIN_PICKUP_KG ? 'No capacity left tonight'
        : km > MAX_RADIUS_KM ? `Too far at ${km.toFixed(1)} km`
        : slack < 0 ? 'Cannot arrive with enough safe time left'
        : null

      const parts = [
        { label: 'Proximity', max: 35, points: 35 * clamp(1 - km / MAX_RADIUS_KM) },
        { label: 'Capacity fit', max: 30, points: 30 * clamp(openKg / lotKg) },
        { label: 'Time to spare', max: 20, points: 20 * clamp(slack / 120) },
        { label: 'Need tonight', max: 15, points: 15 * ngo.need },
      ].map((p) => ({ ...p, points: Math.round(p.points) }))

      return {
        ngo, km, eta, openKg, parts, blockedBy,
        score: blockedBy ? 0 : parts.reduce((s, p) => s + p.points, 0),
      }
    })
    .sort((a, b) => b.score - a.score || a.km - b.km)
}

// ── Recovery plan ────────────────────────────────────────────────────────────

/** balanced: forecast sales first, donate the rest. The partner can force either extreme. */
export type Strategy = 'balanced' | 'sell' | 'donate'

export interface Allocation {
  ngoId: string
  qty: number
}

export interface RecoveryPlan {
  suggestedPrice: number
  price: number
  /** Units the engine expects students to buy. */
  sellQty: number
  allocations: Allocation[]
  donateQty: number
  /** Units with neither forecast demand nor an NGO. They stay listed. */
  uncoveredQty: number
  expectedRevenue: number
  matches: NgoMatch[]
  reasons: string[]
}

export function planRecovery(
  listing: SurplusLot, outlet: Outlet, ngos: Ngo[], donations: Donation[], now: SimTime,
  { price: priceOverride, strategy = 'balanced', autoDonate = listing.autoDonate }: { price?: number; strategy?: Strategy; autoDonate?: boolean } = {},
): RecoveryPlan {
  const lot = { ...listing, autoDonate }
  const suggestedPrice = suggestPrice(lot, now)
  const price = priceOverride ?? suggestedPrice
  const matches = rankNgos(lot, outlet, ngos, donations, now)
  // Past the cut-off, auto-donate offers the lot straight away if any NGO can still take it.
  const leavingNow =
    autoDonate && now >= donateCutoff(lot) && lot.remaining * lot.unitKg >= MIN_PICKUP_KG && matches.some((m) => !m.blockedBy)
  const forecast = leavingNow ? 0 : forecastUnits(lot, price, now)
  const sellQty = strategy === 'donate' ? 0 : Math.min(lot.remaining, forecast)

  let rest = lot.remaining - sellQty
  const allocations: Allocation[] = []
  for (const m of matches) {
    if (m.blockedBy || strategy === 'sell') continue
    const qty = Math.min(rest, Math.floor(m.openKg / lot.unitKg))
    if (qty * lot.unitKg < MIN_PICKUP_KG) continue
    allocations.push({ ngoId: m.ngo.id, qty })
    rest -= qty
  }
  const donateQty = allocations.reduce((s, a) => s + a.qty, 0)

  const off = Math.round((1 - price / lot.mrp) * 100)
  const reasons: string[] = []
  if (strategy === 'donate') {
    reasons.push('You chose to donate everything an NGO can safely take.')
  } else if (now >= saleCutoff(lot)) {
    reasons.push('The student sale window has closed, so nothing is planned for sale.')
  } else if (leavingNow) {
    reasons.push('The NGO cut-off has passed, so unsold food goes to NGOs now and no sales are forecast.')
  } else {
    const end = sellUntil(lot, now)
    const hours = hoursUntil(end, now)
    reasons.push(
      hours === HORIZON_HOURS
        ? `Sales are forecast for the next ${HORIZON_HOURS} hours only, the furthest ahead this engine plans.`
        : `Sales are forecast for ${duration(hours * 60)}, until ${clock(end)}, when ${end === saleCutoff(lot) ? 'student sales close' : 'unsold food goes to NGOs'}.`,
      `At ₹${price} (${off}% off) we assume ${demandPerHour(lot, price).toFixed(1)} sales an hour. After a ${Math.round((1 - FORECAST_MARGIN) * 100)}% safety margin, that is ${forecast} in total. You have ${lot.remaining}.`,
    )
  }
  if (donateQty > 0) {
    const best = matches.find((m) => m.ngo.id === allocations[0].ngoId)!
    reasons.push(
      `${best.ngo.name} is the strongest match: ${best.km.toFixed(1)} km away, arriving in about ${best.eta} min, with room for ${best.openKg.toFixed(1)} kg.`,
    )
  } else if (strategy === 'sell') {
    reasons.push(rest > 0 ? `You chose to sell everything. ${rest} may not sell in time.` : 'You chose to sell everything, and demand should cover it.')
  } else if (sellQty === lot.remaining) {
    reasons.push('Forecast demand covers the whole lot, so no donation is needed yet.')
  } else if (matches.every((m) => m.blockedBy)) {
    reasons.push('No NGO can safely take this food right now.')
  } else {
    reasons.push(`What is left over is under ${MIN_PICKUP_KG} kg, too little for a separate pickup.`)
  }
  if (autoDonate && now < donateCutoff(lot)) {
    const day = Math.floor(donateCutoff(lot) / DAY) - Math.floor(now / DAY)
    reasons.push(
      `Anything still unsold is offered to NGOs automatically ${day > 0 ? `in ${duration(donateCutoff(lot) - now)}` : `at ${clock(donateCutoff(lot))}`}, while it is still safe to serve.`,
    )
  }

  return {
    suggestedPrice, price, sellQty, allocations, donateQty,
    uncoveredQty: rest, expectedRevenue: sellQty * price, matches, reasons,
  }
}

// ── Inventory risk ───────────────────────────────────────────────────────────

/** Units that regular sales will not clear before the sale cut-off. */
export function atRiskUnits(b: InventoryBatch, now: SimTime): number {
  const daysLeft = Math.max(0, saleCutoff(b) - now) / DAY
  return Math.max(0, Math.floor(b.qty) - Math.floor(b.dailyVelocity * daysLeft))
}

// ── Student ranking ──────────────────────────────────────────────────────────

/** Orders the marketplace by nearness, discount, and how soon the food must be eaten. */
export function studentScore(lot: SurplusLot, outlet: Outlet, student: Student, now: SimTime): number {
  const near = 1 - clamp(distanceKm(outlet.location, student.location) / 5)
  const discount = 1 - (lot.price ?? lot.mrp) / lot.mrp
  const urgency = 1 - clamp((saleCutoff(lot) - now) / RULES[lot.category].urgencyWindow)
  return Math.round(100 * (0.35 * near + 0.35 * discount + 0.3 * urgency))
}
