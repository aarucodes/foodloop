import { useState } from 'react'
import { PackageCheck, Sparkles } from 'lucide-react'
import { FoodArt } from './FoodArt'
import { donateCutoff, sellUntil } from '../services/matchingEngine'
import { when } from '../services/time'
import { useFoodLoop } from '../store/context'
import type { DonationStatus, OrderStatus } from '../types'
import { PlanDialog } from './PlanDialog'
import { SafeWindow } from './SafeWindow'
import { Button, DietMark, Empty, Section, Tag } from './ui'

const DONATION_LABEL: Record<DonationStatus, string> = {
  offered: 'Waiting for reply', accepted: 'Accepted, awaiting pickup', collected: 'On its way', distributed: 'Served',
  declined: 'Declined', rejected: 'Failed safety check', expired: 'Lapsed',
}
const ORDER_LABEL: Record<OrderStatus, string> = {
  placed: 'New', ready: 'Ready', collected: 'Collected', cancelled: 'Cancelled', missed: 'Missed',
}

interface Props {
  outletId: string
  planLotId: string | null
  onPlan: (lotId: string | null) => void
}

/** Decisions, live listings, orders and donations for one outlet. Shared by both partner dashboards. */
export function OutletOperations({ outletId, planLotId, onPlan }: Props) {
  const { state, dispatch } = useFoodLoop()
  const [showAll, setShowAll] = useState(false)
  const { now } = state

  const lots = state.lots.filter((l) => l.outletId === outletId)
  const drafts = lots.filter((l) => l.status === 'draft')
  const listed = lots.filter((l) => l.status === 'listed')
  const orders = state.orders.filter((o) => o.outletId === outletId)
  const open = orders.filter((o) => o.status === 'placed' || o.status === 'ready')
  const past = orders.filter((o) => !open.includes(o))
  const donations = state.donations.filter((d) => d.outletId === outletId)
  const planLot = lots.find((l) => l.id === planLotId)

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="space-y-8">
        <Section title="Needs your decision" count={drafts.length}>
          {drafts.length === 0 && <Empty>No surplus is waiting for a plan.</Empty>}
          <ul className="space-y-3">
            {drafts.map((l) => (
              <li key={l.id} className="panel flex flex-wrap items-center gap-4 p-4">
                <FoodArt image={l.image} className="h-14 w-18 rounded-lg" />
                <div className="min-w-40 flex-1">
                  <p className="font-semibold">{l.remaining} × {l.title}</p>
                  <div className="mt-2 max-w-72">
                    <SafeWindow now={now} from={l.createdAt} until={l.expiresAt} deadline={donateCutoff(l)} verb="Decide within" />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="ghost" onClick={() => dispatch({ type: 'withdrawLot', lotId: l.id })}>Withdraw</Button>
                  <Button variant="primary" onClick={() => onPlan(l.id)}><Sparkles size="1rem" aria-hidden />Plan recovery</Button>
                </div>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="On sale to students" count={listed.length}>
          {listed.length === 0 && <Empty>Nothing is listed. Apply a recovery plan to put food on sale.</Empty>}
          <ul className="space-y-3">
            {listed.map((l) => (
              <li key={l.id} className="panel p-4">
                <div className="flex flex-wrap items-center gap-4">
                  <FoodArt image={l.image} className="h-14 w-18 rounded-lg" />
                  <div className="min-w-40 flex-1">
                    <p className="font-semibold">{l.title}</p>
                    <p className="text-sm text-muted">{l.remaining} of {l.initialQty} left at ₹{l.price} <s>₹{l.mrp}</s></p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="ghost" onClick={() => dispatch({ type: 'withdrawLot', lotId: l.id })}>Withdraw</Button>
                    <Button onClick={() => onPlan(l.id)}>Adjust plan</Button>
                  </div>
                </div>
                <div className="mt-3">
                  <SafeWindow
                    now={now} from={l.createdAt} until={l.expiresAt} deadline={sellUntil(l, now)} verb="On sale for another"
                    marker={l.autoDonate ? { at: donateCutoff(l), label: `Unsold food goes to NGOs ${when(donateCutoff(l), now)}` } : undefined}
                  />
                  <p className="mt-1.5 text-xs text-muted">
                    {!l.autoDonate ? 'Auto-donate is off' : donateCutoff(l) > now ? `Unsold food is offered to NGOs from ${when(donateCutoff(l), now)}` : 'Past the NGO cut-off. Students only.'}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      <div className="space-y-8">
        <Section title="Orders to hand over" count={open.length}>
          {open.length === 0 && <Empty>No orders are waiting.</Empty>}
          <ul className="space-y-3">
            {open.map((o) => (
              <li key={o.id} className="panel p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-muted">Pickup code</p>
                    <p className="text-xl font-semibold tabular-nums">{o.code}</p>
                  </div>
                  <Tag tone={o.status === 'ready' ? 'brand' : 'warn'}>{ORDER_LABEL[o.status]}</Tag>
                </div>
                <ul className="mt-2 text-sm">{o.lines.map((l) => <li key={l.lotId}>{l.qty} × {l.title}</li>)}</ul>
                <p className="mt-1 text-xs text-muted">
                  {o.buyer === 'you' ? 'Demo student' : 'Simulated student'}, {o.fulfilment === 'pickup' ? 'self-pickup' : 'hostel drop'}, by {when(o.collectBy, now)}
                </p>
                {o.status === 'placed'
                  ? <Button className="mt-3 w-full" onClick={() => dispatch({ type: 'markReady', orderId: o.id })}>Mark ready</Button>
                  : <Button variant="primary" className="mt-3 w-full" onClick={() => dispatch({ type: 'handOver', orderId: o.id })}><PackageCheck size="1rem" aria-hidden />Code matches, hand over</Button>}
              </li>
            ))}
          </ul>
          {past.length > 0 && (
            <div className="mt-3">
              <button type="button" aria-expanded={showAll} onClick={() => setShowAll(!showAll)} className="min-h-9 text-sm font-semibold text-brand underline">
                {showAll ? 'Hide' : 'Show'} {past.length} past {past.length === 1 ? 'order' : 'orders'}
              </button>
              {showAll && (
                <ul className="panel mt-2 divide-y divide-line text-sm">
                  {past.map((o) => (
                    <li key={o.id} className="flex justify-between gap-3 px-3 py-2">
                      <span>{o.lines.map((l) => `${l.qty} × ${l.title}`).join(', ')}</span>
                      <span className="shrink-0 text-muted">{ORDER_LABEL[o.status]}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </Section>

        <Section title="Donations" count={donations.length}>
          {donations.length === 0 && <Empty>No donations yet tonight.</Empty>}
          <ul className={donations.length ? 'panel divide-y divide-line' : ''}>
            {donations.map((d) => (
              <li key={d.id} className="p-3.5 text-sm">
                <p className="font-semibold">{d.qty} × {d.title}</p>
                <p className="text-muted">{state.ngos.find((n) => n.id === d.ngoId)!.name}</p>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <Tag tone={['accepted', 'collected', 'distributed'].includes(d.status) ? 'ngo' : d.status === 'offered' ? 'warn' : 'neutral'}>{DONATION_LABEL[d.status]}</Tag>
                  <DietMark diet={d.diet} />
                </div>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      {planLot && <PlanDialog key={planLot.id} lot={planLot} onClose={() => onPlan(null)} />}
    </div>
  )
}
