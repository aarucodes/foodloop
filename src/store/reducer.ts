import type {
  Activity, AppState, Donation, Fulfilment, LossReason, Notice, Order, OrderLine, Source, SurplusLot,
} from '../types'
import { createInitialState } from '../services/mockData'
import {
  demandPerHour, donateCutoff, isBuyable, MIN_PICKUP_KG, openCapacityKg, rankNgos, RULES, saleCutoff,
  type Allocation,
} from '../services/matchingEngine'
import { DAY } from '../services/time'

export const DROP_FEE = 15
const STEP = 15

export type NewLot = Omit<
  SurplusLot,
  'id' | 'source' | 'remaining' | 'createdAt' | 'status' | 'autoDonate' | 'declinedBy' | 'demandCarry' | 'price'
>

export type Action =
  | { type: 'tick'; minutes: number }
  | { type: 'addLot'; id: string; lot: NewLot }
  | { type: 'releaseBatch'; id: string; batchId: string; qty: number }
  | { type: 'applyPlan'; lotId: string; price: number; allocations: Allocation[]; autoDonate: boolean }
  | { type: 'withdrawLot'; lotId: string }
  | { type: 'setCartQty'; lotId: string; qty: number }
  | { type: 'checkout'; fulfilment: Fulfilment }
  | { type: 'cancelOrder'; orderId: string }
  | { type: 'markReady'; orderId: string }
  | { type: 'handOver'; orderId: string }
  | { type: 'acceptDonation'; donationId: string }
  | { type: 'declineDonation'; donationId: string }
  | { type: 'collectDonation'; donationId: string; safe: boolean }
  | { type: 'distributeDonation'; donationId: string; peopleServed: number }
  | { type: 'toggleAccepting'; ngoId: string }
  | { type: 'dismissNotice'; id: number }
  | { type: 'hydrate'; state: AppState }
  | { type: 'reset' }

// The helpers below mutate a private clone made at the top of `reducer`.

const nextId = (s: AppState, prefix: string) => `${prefix}${s.seq++}`
const outletOf = (s: AppState, id: string) => s.outlets.find((o) => o.id === id)!
const ngoOf = (s: AppState, id: string) => s.ngos.find((n) => n.id === id)!
const kg = (n: number) => `${n.toFixed(1)} kg`

function log(s: AppState, kind: Activity['kind'], text: string) {
  s.activity.unshift({ id: nextId(s, 'a'), at: s.now, kind, text })
  s.activity.length = Math.min(s.activity.length, 60)
}

function notify(s: AppState, tone: Notice['tone'], text: string) {
  s.notice = { id: s.seq++, tone, text }
}

function lose(s: AppState, source: Source, title: string, lostKg: number, reason: LossReason) {
  s.losses.push({ id: nextId(s, 'x'), at: s.now, source, title, kg: lostKg, reason })
  log(s, 'loss', `${kg(lostKg)} of ${title} lost: ${reason}`)
}

function takeFromLot(lot: SurplusLot, qty: number) {
  lot.remaining -= qty
  if (lot.remaining === 0) lot.status = 'closed'
}

function returnToLot(s: AppState, lotId: string, qty: number) {
  const lot = s.lots.find((l) => l.id === lotId)
  if (!lot) return
  lot.remaining += qty
  if (lot.status === 'closed') lot.status = lot.price === null ? 'draft' : 'listed'
}

function offer(s: AppState, lot: SurplusLot, allocations: Allocation[]): number {
  let offered = 0
  for (const { ngoId, qty: wanted } of allocations) {
    const ngo = ngoOf(s, ngoId)
    // Re-check capacity and stock here: the plan may be older than the state.
    const qty = Math.min(wanted, lot.remaining, Math.floor(openCapacityKg(ngo, s.donations) / lot.unitKg))
    if (qty <= 0) continue
    takeFromLot(lot, qty)
    const donation: Donation = {
      id: nextId(s, 'd'), lotId: lot.id, outletId: lot.outletId, source: lot.source, ngoId,
      title: lot.title, image: lot.image, diet: lot.diet, storage: lot.storage, allergens: lot.allergens,
      unit: lot.unit, qty, kg: qty * lot.unitKg, expiresAt: lot.expiresAt, offeredAt: s.now,
      status: 'offered', peopleServed: null,
    }
    s.donations.unshift(donation)
    log(s, 'donation', `${outletOf(s, lot.outletId).name} offered ${kg(donation.kg)} of ${lot.title} to ${ngo.name}`)
    offered += qty
  }
  return offered
}

/** Offers everything left in a lot to eligible NGOs, best match first. */
function offerRemaining(s: AppState, lot: SurplusLot) {
  for (const m of rankNgos(lot, outletOf(s, lot.outletId), s.ngos, s.donations, s.now)) {
    if (m.blockedBy || lot.remaining * lot.unitKg < MIN_PICKUP_KG) continue
    offer(s, lot, [{ ngoId: m.ngo.id, qty: lot.remaining }])
  }
}

function createOrder(
  s: AppState, buyer: Order['buyer'], outletId: string, picks: { lot: SurplusLot; qty: number }[],
  fulfilment: Fulfilment, status: Order['status'],
) {
  const lines = picks.map(({ lot, qty }): OrderLine => {
    takeFromLot(lot, qty)
    return { lotId: lot.id, title: lot.title, qty, price: lot.price!, mrp: lot.mrp, kg: qty * lot.unitKg }
  })
  const n = s.seq++
  s.orders.unshift({
    id: `o${n}`, code: String(1000 + ((n * 7919) % 9000)), buyer, outletId,
    source: outletOf(s, outletId).source, lines, fulfilment,
    fee: fulfilment === 'hostel-drop' ? DROP_FEE : 0, status, placedAt: s.now,
    collectBy: Math.min(...picks.map((p) => p.lot.expiresAt)),
  })
}

function step(s: AppState, minutes: number) {
  s.now += minutes

  for (const b of s.batches) {
    if (b.qty <= 0) continue
    b.qty = Math.max(0, b.qty - (b.dailyVelocity * minutes) / DAY)
    if (s.now >= b.expiresAt) {
      const left = Math.floor(b.qty)
      if (left > 0) lose(s, 'instamart', b.title, left * b.unitKg, 'expired unsold')
      b.qty = 0
    }
  }

  // Offers nobody answered go back on the market while the food is still safe.
  for (const d of s.donations) {
    if (d.status !== 'offered') continue
    const lot = s.lots.find((l) => l.id === d.lotId)
    if (lot && s.now >= d.expiresAt - RULES[lot.category].donateBuffer) {
      d.status = 'expired'
      returnToLot(s, d.lotId, d.qty)
      log(s, 'donation', `The offer of ${d.title} to ${ngoOf(s, d.ngoId).name} lapsed`)
    }
  }

  for (const lot of s.lots) {
    if (isBuyable(lot, s.now) && lot.price !== null) {
      lot.demandCarry += demandPerHour(lot, lot.price) * (minutes / 60) * outletOf(s, lot.outletId).footfall
      const qty = Math.min(lot.remaining, Math.floor(lot.demandCarry))
      if (qty > 0) {
        lot.demandCarry -= qty
        createOrder(s, 'simulated', lot.outletId, [{ lot, qty }], 'pickup', 'collected')
        log(s, 'sale', `Simulated students bought ${qty} × ${lot.title}`)
      }
    }
    if (lot.status === 'listed' && lot.autoDonate && s.now >= donateCutoff(lot)) offerRemaining(s, lot)
    // Food still held by an open offer or order is settled by its own rule below.
    if ((lot.status === 'listed' || lot.status === 'draft') && s.now >= lot.expiresAt) {
      if (lot.remaining > 0) lose(s, lot.source, lot.title, lot.remaining * lot.unitKg, 'expired unsold')
      lot.status = 'expired'
    }
  }

  for (const o of s.orders) {
    if ((o.status === 'placed' || o.status === 'ready') && s.now >= o.collectBy) {
      o.status = 'missed'
      for (const l of o.lines) lose(s, o.source, l.title, l.kg, 'order not collected')
    }
  }
  for (const d of s.donations) {
    if ((d.status === 'accepted' || d.status === 'collected') && s.now >= d.expiresAt) {
      const reason = d.status === 'accepted' ? 'donation not collected' : 'donation not served in time'
      d.status = 'expired'
      lose(s, d.source, d.title, d.kg, reason)
    }
  }
}

export function reducer(state: AppState, action: Action): AppState {
  if (action.type === 'hydrate') return action.state
  if (action.type === 'reset') return createInitialState()

  const s = structuredClone(state)
  switch (action.type) {
    case 'tick': {
      s.notice = null
      for (let left = action.minutes; left > 0; left -= STEP) step(s, Math.min(STEP, left))
      return s
    }

    case 'addLot': {
      s.lots.unshift({
        ...action.lot, id: action.id, source: outletOf(s, action.lot.outletId).source,
        remaining: action.lot.initialQty, createdAt: s.now, status: 'draft', price: null,
        autoDonate: true, declinedBy: [], demandCarry: 0,
      })
      return s
    }

    case 'releaseBatch': {
      const b = s.batches.find((x) => x.id === action.batchId)
      if (!b) return state
      const qty = Math.min(Math.floor(b.qty), Math.floor(action.qty))
      if (qty <= 0 || s.now >= saleCutoff(b)) return state
      b.qty -= qty
      s.lots.unshift({
        id: action.id, outletId: b.outletId, source: 'instamart', title: b.title, image: b.image,
        category: b.category, diet: b.diet, allergens: b.allergens, storage: b.storage, unit: b.unit,
        unitKg: b.unitKg, initialQty: qty, remaining: qty, mrp: b.mrp, floorPrice: b.floorPrice,
        price: null, createdAt: s.now, expiresAt: b.expiresAt, status: 'draft', autoDonate: true,
        declinedBy: [], demandCarry: 0,
      })
      return s
    }

    case 'applyPlan': {
      const lot = s.lots.find((l) => l.id === action.lotId)
      if (!lot || (lot.status !== 'draft' && lot.status !== 'listed') || s.now >= lot.expiresAt) return state
      lot.price = Math.min(lot.mrp, Math.max(lot.floorPrice, Math.round(action.price)))
      lot.autoDonate = action.autoDonate
      lot.status = 'listed'
      const offered = offer(s, lot, action.allocations)
      const onSale = isBuyable(lot, s.now) ? lot.remaining : 0
      if (onSale > 0) log(s, 'listing', `${outletOf(s, lot.outletId).name} listed ${onSale} × ${lot.title} at ₹${lot.price}`)
      const parts = [
        onSale > 0 && `${onSale} listed for students at ₹${lot.price}`,
        offered > 0 && `${offered} offered to NGOs`,
      ].filter(Boolean)
      notify(s, parts.length ? 'good' : 'warn', parts.length ? `${lot.title}: ${parts.join(', ')}` : `${lot.title} has no safe route left`)
      return s
    }

    case 'withdrawLot': {
      const lot = s.lots.find((l) => l.id === action.lotId)
      if (!lot || (lot.status !== 'draft' && lot.status !== 'listed')) return state
      lot.status = 'withdrawn'
      notify(s, 'good', `${lot.title} withdrawn. Existing orders still stand.`)
      return s
    }

    case 'setCartQty': {
      const lot = s.lots.find((l) => l.id === action.lotId)
      const qty = lot && isBuyable(lot, s.now) ? Math.min(lot.remaining, Math.max(0, Math.floor(action.qty))) : 0
      if (qty > 0) s.cart[action.lotId] = qty
      else delete s.cart[action.lotId]
      return s
    }

    case 'checkout': {
      const groups = new Map<string, { lot: SurplusLot; qty: number }[]>()
      let changed = false
      for (const [lotId, wanted] of Object.entries(s.cart)) {
        const lot = s.lots.find((l) => l.id === lotId)
        const qty = lot && isBuyable(lot, s.now) ? Math.min(wanted, lot.remaining) : 0
        if (qty < wanted) changed = true
        if (lot && qty > 0) {
          s.cart[lotId] = qty
          groups.set(lot.outletId, [...(groups.get(lot.outletId) ?? []), { lot, qty }])
        } else {
          delete s.cart[lotId]
        }
      }
      // Never charge for a bag the student has not seen.
      if (changed) {
        notify(s, 'warn', 'Some food sold out while you were browsing. Check your updated bag, then reserve.')
        return s
      }
      if (groups.size === 0) return state
      for (const [outletId, picks] of groups) {
        createOrder(s, 'you', outletId, picks, action.fulfilment, 'placed')
        log(s, 'sale', `You reserved ${picks.map((p) => `${p.qty} × ${p.lot.title}`).join(', ')} at ${outletOf(s, outletId).name}`)
      }
      s.cart = {}
      notify(s, 'good', groups.size === 1 ? 'Order reserved. Your code is in Your orders.' : `${groups.size} orders reserved, one per outlet.`)
      return s
    }

    case 'cancelOrder': {
      const o = s.orders.find((x) => x.id === action.orderId)
      if (!o || o.status !== 'placed') return state
      o.status = 'cancelled'
      for (const l of o.lines) returnToLot(s, l.lotId, l.qty)
      notify(s, 'good', 'Order cancelled. The food is back with the outlet.')
      return s
    }

    case 'markReady': {
      const o = s.orders.find((x) => x.id === action.orderId)
      if (!o || o.status !== 'placed') return state
      o.status = 'ready'
      return s
    }

    case 'handOver': {
      const o = s.orders.find((x) => x.id === action.orderId)
      if (!o || o.status !== 'ready') return state
      o.status = 'collected'
      notify(s, 'good', `Order ${o.code} handed over`)
      log(s, 'sale', `Order ${o.code} collected from ${outletOf(s, o.outletId).name}`)
      return s
    }

    case 'acceptDonation': {
      const d = s.donations.find((x) => x.id === action.donationId)
      if (!d || d.status !== 'offered') return state
      d.status = 'accepted'
      notify(s, 'good', `Accepted ${kg(d.kg)} of ${d.title}`)
      log(s, 'donation', `${ngoOf(s, d.ngoId).name} accepted ${kg(d.kg)} of ${d.title}`)
      return s
    }

    case 'declineDonation': {
      const d = s.donations.find((x) => x.id === action.donationId)
      const lot = d && s.lots.find((l) => l.id === d.lotId)
      if (!d || !lot || d.status !== 'offered') return state
      d.status = 'declined'
      lot.declinedBy.push(d.ngoId)
      log(s, 'donation', `${ngoOf(s, d.ngoId).name} declined ${d.title}`)
      returnToLot(s, lot.id, d.qty)
      const next = rankNgos(lot, outletOf(s, lot.outletId), s.ngos, s.donations, s.now).find((m) => !m.blockedBy)
      const moved = next ? offer(s, lot, [{ ngoId: next.ngo.id, qty: d.qty }]) : 0
      notify(
        s, moved ? 'good' : 'warn',
        moved ? `Declined. Re-offered to ${next!.ngo.name}.` : 'Declined. No other NGO can take it, so it is back with the outlet.',
      )
      return s
    }

    case 'collectDonation': {
      const d = s.donations.find((x) => x.id === action.donationId)
      if (!d || d.status !== 'accepted') return state
      if (action.safe) {
        d.status = 'collected'
        notify(s, 'good', `${d.title} passed the safety check and is on its way`)
        log(s, 'donation', `${ngoOf(s, d.ngoId).name} collected ${kg(d.kg)} of ${d.title}`)
      } else {
        d.status = 'rejected'
        lose(s, d.source, d.title, d.kg, 'failed safety check')
        notify(s, 'warn', `${d.title} rejected and recorded as lost`)
      }
      return s
    }

    case 'distributeDonation': {
      const d = s.donations.find((x) => x.id === action.donationId)
      if (!d || d.status !== 'collected') return state
      d.status = 'distributed'
      d.peopleServed = Math.max(0, Math.round(action.peopleServed))
      notify(s, 'good', `${d.peopleServed} people served`)
      log(s, 'donation', `${ngoOf(s, d.ngoId).name} served ${d.peopleServed} people with ${d.title}`)
      return s
    }

    case 'toggleAccepting': {
      const n = s.ngos.find((x) => x.id === action.ngoId)
      if (!n) return state
      n.accepting = !n.accepting
      return s
    }

    case 'dismissNotice':
      if (s.notice?.id !== action.id) return state
      s.notice = null
      return s
  }
}

/** Cart lines that can still be bought, clamped to current stock. */
export function cartLines(s: AppState) {
  return Object.entries(s.cart).flatMap(([id, qty]) => {
    const lot = s.lots.find((l) => l.id === id)
    return lot && isBuyable(lot, s.now) ? [{ lot, qty: Math.min(qty, lot.remaining) }] : []
  })
}
