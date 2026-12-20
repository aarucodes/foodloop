import { describe, expect, it } from 'vitest'
import { createInitialState, START } from '../services/mockData'
import {
  atRiskUnits, donateCutoff, forecastUnits, planRecovery, rankNgos, saleCutoff, sellUntil, suggestPrice,
  type Strategy,
} from '../services/matchingEngine'
import { rescueRate, todayImpact } from '../services/impact'
import type { AppState } from '../types'
import { reducer, type Action } from './reducer'

const ACTIVE = ['offered', 'accepted', 'collected', 'distributed']
const run = (s: AppState, ...actions: Action[]) => actions.reduce(reducer, s)
const lotOf = (s: AppState, id: string) => s.lots.find((l) => l.id === id)!
const outletFor = (s: AppState, lotId: string) => s.outlets.find((o) => o.id === lotOf(s, lotId).outletId)!
const planFor = (s: AppState, id: string) =>
  planRecovery(lotOf(s, id), outletFor(s, id), s.ngos, s.donations, s.now)

/** Every unit of a lot must be somewhere: stock, orders, donations or losses. */
function accountedKg(s: AppState, id: string) {
  const lot = lotOf(s, id)
  const inStock = lot.status === 'expired' ? 0 : lot.remaining * lot.unitKg
  const ordered = s.orders
    .filter((o) => !['cancelled', 'missed'].includes(o.status))
    .flatMap((o) => o.lines)
    .filter((l) => l.lotId === id)
    .reduce((a, l) => a + l.kg, 0)
  const given = s.donations.filter((d) => d.lotId === id && ACTIVE.includes(d.status)).reduce((a, d) => a + d.kg, 0)
  const lost = s.losses.filter((l) => l.title === lot.title).reduce((a, l) => a + l.kg, 0)
  return inStock + ordered + given + lost
}

describe('recovery engine', () => {
  it('splits a large lot between students and NGOs and accounts for every unit', () => {
    const p = planFor(createInitialState(), 'lemon-rice')
    expect(p.sellQty).toBeGreaterThan(0)
    expect(p.donateQty).toBeGreaterThan(0)
    expect(p.sellQty + p.donateQty + p.uncoveredQty).toBe(42)
  })

  it('keeps prices between floor and MRP, and discounts more as time runs out', () => {
    const lot = lotOf(createInitialState(), 'chicken-biryani')
    const early = suggestPrice(lot, START)
    const late = suggestPrice(lot, saleCutoff(lot) - 20)
    expect(late).toBeLessThan(early)
    expect(late).toBeGreaterThanOrEqual(lot.floorPrice)
    expect(early).toBeLessThanOrEqual(lot.mrp)
  })

  it('respects diet and cold-storage limits', () => {
    const s = createInitialState()
    const shelterBlock = (id: string) =>
      rankNgos(lotOf(s, id), outletFor(s, id), s.ngos, s.donations, s.now).find((m) => m.ngo.id === 'night-shelter')!.blockedBy
    expect(shelterBlock('chicken-biryani')).toMatch(/vegetarian/)
    expect(shelterBlock('curd-rice')).toMatch(/cold storage/)
  })

  it('blocks every NGO when food cannot arrive safely', () => {
    const s = createInitialState()
    const lot = lotOf(s, 'lemon-rice')
    const matches = rankNgos(lot, outletFor(s, 'lemon-rice'), s.ngos, [], lot.expiresAt - 60)
    expect(matches.every((m) => m.blockedBy)).toBe(true)
  })

  it('flags only batches that regular sales will not clear', () => {
    const s = createInitialState()
    expect(atRiskUnits(s.batches.find((b) => b.id === 'b-milk')!, s.now)).toBeGreaterThan(0)
    expect(atRiskUnits(s.batches.find((b) => b.id === 'b-eggs')!, s.now)).toBe(0)
  })
})

describe('sales forecast', () => {
  const lemon = () => lotOf(createInitialState(), 'lemon-rice')

  it('stops counting sales at the NGO cut-off when auto-donate is on', () => {
    const lot = lemon()
    expect(sellUntil(lot, START)).toBe(donateCutoff(lot))
    expect(donateCutoff(lot) - START).toBe(120)
    // Hours after the hand-over to NGOs must not add sales.
    expect(forecastUnits(lot, 50, START)).toBeLessThan(forecastUnits({ ...lot, autoDonate: false }, 50, START))
  })

  it('uses the full sale window when auto-donate is off', () => {
    const lot = { ...lemon(), autoDonate: false }
    expect(sellUntil(lot, START)).toBe(saleCutoff(lot))
  })

  it('shrinks to zero as the cut-off approaches', () => {
    const lot = lemon()
    const units = [0, 30, 60, 90, 119].map((m) => forecastUnits(lot, 50, START + m))
    expect(units).toEqual([...units].sort((a, b) => b - a))
    expect(units.at(-1)).toBe(0)
  })

  it('forecasts no sales after the cut-off while an NGO can still take the food', () => {
    const s = createInitialState()
    const lot = lotOf(s, 'lemon-rice')
    const at = donateCutoff(lot) + 5
    const p = planRecovery(lot, outletFor(s, 'lemon-rice'), s.ngos, s.donations, at)
    expect(p.sellQty).toBe(0)
    expect(p.donateQty).toBe(42)
  })

  it('gives lemon rice a cautious split that mostly goes to NGOs', () => {
    const p = planFor(createInitialState(), 'lemon-rice')
    expect([p.sellQty, p.donateQty, p.uncoveredQty]).toEqual([10, 32, 0])
    expect(p.expectedRevenue).toBe(500)
  })

  it('does not exceed what the simulated evening then sells by the cut-off by more than 2', () => {
    let s = createInitialState()
    const p = planFor(s, 'lemon-rice')
    s = run(s,
      { type: 'applyPlan', lotId: 'lemon-rice', price: p.price, allocations: p.allocations, autoDonate: true },
      { type: 'tick', minutes: 120 })
    const sold = s.orders.flatMap((o) => o.lines).filter((l) => l.lotId === 'lemon-rice').reduce((a, l) => a + l.qty, 0)
    expect(sold).toBeGreaterThan(0)
    expect(p.sellQty - sold).toBeLessThanOrEqual(2)
  })

  it('reconciles sold, donated and uncovered units for every lot, time, strategy and setting', () => {
    const s = createInitialState()
    for (const lot of s.lots.filter((l) => l.remaining > 0))
      for (const strategy of ['balanced', 'sell', 'donate'] as Strategy[])
        for (const autoDonate of [true, false])
          for (let now = START; now <= lot.expiresAt + 30; now += 15) {
            const p = planRecovery(lot, outletFor(s, lot.id), s.ngos, s.donations, now, { strategy, autoDonate })
            expect(p.sellQty + p.donateQty + p.uncoveredQty).toBe(lot.remaining)
            expect(Math.min(p.sellQty, p.donateQty, p.uncoveredQty)).toBeGreaterThanOrEqual(0)
            if (now >= saleCutoff(lot)) expect(p.sellQty).toBe(0)
          }
  })

  it('re-plans a partly sold lot against what is left, and still accounts for the original 42', () => {
    let s = createInitialState()
    s = run(s,
      { type: 'applyPlan', lotId: 'lemon-rice', price: 50, allocations: [], autoDonate: true },
      { type: 'setCartQty', lotId: 'lemon-rice', qty: 5 },
      { type: 'checkout', fulfilment: 'pickup' })
    const p = planFor(s, 'lemon-rice')
    expect(p.sellQty + p.donateQty + p.uncoveredQty).toBe(37)
    s = run(s, { type: 'applyPlan', lotId: 'lemon-rice', price: p.price, allocations: p.allocations, autoDonate: true })
    const offered = s.donations.filter((d) => d.lotId === 'lemon-rice').reduce((a, d) => a + d.qty, 0)
    expect(5 + lotOf(s, 'lemon-rice').remaining + offered).toBe(42)
  })
})

describe('student journey', () => {
  it('reserves stock, then counts impact only after handover', () => {
    let s = run(
      createInitialState(),
      { type: 'setCartQty', lotId: 'veg-biryani', qty: 2 },
      { type: 'checkout', fulfilment: 'pickup' },
    )
    const order = s.orders[0]
    expect(order).toMatchObject({ buyer: 'you', status: 'placed', outletId: 'dum' })
    expect(lotOf(s, 'veg-biryani').remaining).toBe(17)
    expect(todayImpact(s).studentsKg).toBe(0)
    s = run(s, { type: 'markReady', orderId: order.id }, { type: 'handOver', orderId: order.id })
    expect(todayImpact(s)).toMatchObject({ studentsKg: 0.9, revenue: 220, savings: 220 })
  })

  it('creates one order, and one drop fee, per outlet', () => {
    const s = run(
      createInitialState(),
      { type: 'setCartQty', lotId: 'idli', qty: 1 },
      { type: 'setCartQty', lotId: 'croissant', qty: 1 },
      { type: 'checkout', fulfilment: 'hostel-drop' },
    )
    expect(s.orders.filter((o) => o.buyer === 'you').map((o) => o.fee)).toEqual([15, 15])
  })

  it('returns stock on cancel, and refuses to cancel once ready', () => {
    const s = run(
      createInitialState(),
      { type: 'setCartQty', lotId: 'idli', qty: 13 },
      { type: 'checkout', fulfilment: 'pickup' },
    )
    const orderId = s.orders[0].id
    expect(lotOf(s, 'idli').status).toBe('closed')
    const ready = run(s, { type: 'markReady', orderId }, { type: 'cancelOrder', orderId })
    expect(ready.orders[0].status).toBe('ready')
    expect(lotOf(run(s, { type: 'cancelOrder', orderId }), 'idli')).toMatchObject({ remaining: 13, status: 'listed' })
  })

  it('does not silently charge for a changed bag', () => {
    const s = createInitialState()
    s.cart = { idli: 99 }
    const after = run(s, { type: 'checkout', fulfilment: 'pickup' })
    expect(after.orders).toHaveLength(1)
    expect(after.cart.idli).toBe(13)
    expect(after.notice?.tone).toBe('warn')
  })
})

describe('restaurant and Instamart journeys', () => {
  it('applies a plan: lists for students and offers the rest', () => {
    const before = createInitialState()
    const p = planFor(before, 'lemon-rice')
    const s = run(before, {
      type: 'applyPlan', lotId: 'lemon-rice', price: p.price, allocations: p.allocations, autoDonate: true,
    })
    expect(lotOf(s, 'lemon-rice')).toMatchObject({ status: 'listed', price: p.price, remaining: 42 - p.donateQty })
    expect(s.donations.filter((d) => d.lotId === 'lemon-rice')).toHaveLength(p.allocations.length)
  })

  it('releases batch stock without creating or losing units', () => {
    const s = run(createInitialState(), { type: 'releaseBatch', id: 'new', batchId: 'b-milk', qty: 40 })
    expect(s.batches.find((b) => b.id === 'b-milk')!.qty).toBe(56)
    expect(lotOf(s, 'new')).toMatchObject({ remaining: 40, source: 'instamart', status: 'draft' })
  })
})

describe('NGO journey', () => {
  it('accepts, collects and distributes', () => {
    const s = run(
      createInitialState(),
      { type: 'acceptDonation', donationId: 'd-dal' },
      { type: 'collectDonation', donationId: 'd-dal', safe: true },
      { type: 'distributeDonation', donationId: 'd-dal', peopleServed: 17 },
    )
    expect(todayImpact(s)).toMatchObject({ ngosKg: 7.2, peopleServed: 17 })
  })

  it('re-routes a declined offer to the next NGO, then back to the outlet', () => {
    let s = createInitialState()
    const tried: string[] = []
    for (let i = 0; i < 5; i++) {
      const open = s.donations.find((d) => d.lotId === 'seed-dal' && d.status === 'offered')
      if (!open) break
      tried.push(open.ngoId)
      s = run(s, { type: 'declineDonation', donationId: open.id })
    }
    expect(tried.length).toBeGreaterThan(1)
    expect(new Set(tried).size).toBe(tried.length)
    expect(lotOf(s, 'seed-dal')).toMatchObject({ remaining: 6, status: 'listed' })
  })

  it('records food that fails the safety check as lost', () => {
    const s = run(createInitialState(), { type: 'collectDonation', donationId: 'd-buns', safe: false })
    expect(s.losses[0]).toMatchObject({ kg: 4, reason: 'failed safety check' })
    expect(rescueRate(todayImpact(s))).toBe(0)
  })
})

describe('the clock', () => {
  it('auto-donates unsold food at the cut-off', () => {
    const before = createInitialState()
    const minutes = donateCutoff(lotOf(before, 'veg-biryani')) - START + 15
    const s = run(before, { type: 'tick', minutes })
    expect(s.donations.some((d) => d.lotId === 'veg-biryani' && d.status === 'offered')).toBe(true)
  })

  it('conserves food across a whole night, at any step size', () => {
    for (const minutes of [15, 60, 180]) {
      let s = createInitialState()
      const ids = ['lemon-rice', 'veg-biryani', 'croissant', 'yoghurt']
      const before = ids.map((id) => accountedKg(s, id))
      for (let t = 0; t < 600; t += minutes) s = run(s, { type: 'tick', minutes })
      ids.forEach((id, i) => expect(accountedKg(s, id)).toBeCloseTo(before[i], 5))
    }
  })

  it('never over-commits NGO capacity', () => {
    const s = run(createInitialState(), { type: 'tick', minutes: 180 })
    for (const n of s.ngos) {
      const held = s.donations.filter((d) => d.ngoId === n.id && ACTIVE.includes(d.status)).reduce((a, d) => a + d.kg, 0)
      expect(held).toBeLessThanOrEqual(n.capacityKg + 1e-9)
    }
  })
})
