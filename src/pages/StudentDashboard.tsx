import { useRef, useState } from 'react'
import { MapPin, ShoppingBag } from 'lucide-react'
import { FoodArt } from '../components/FoodArt'
import { SafeWindow } from '../components/SafeWindow'
import { Button, DietMark, Empty, PageHead, Section, Segmented, Stepper, Tag } from '../components/ui'
import { distanceKm, isBuyable, sellUntil, studentScore } from '../services/matchingEngine'
import { when } from '../services/time'
import { useFoodLoop } from '../store/context'
import { cartLines, DROP_FEE } from '../store/reducer'
import type { Fulfilment, Order, OrderStatus, Source } from '../types'

type DietFilter = 'all' | 'veg' | 'egg'
type Sort = 'best' | 'price' | 'soon'

const STATUS: Record<OrderStatus, string> = {
  placed: 'Being packed', ready: 'Ready', collected: 'Collected', cancelled: 'Cancelled', missed: 'Not collected in time',
}

export default function StudentDashboard() {
  const { state, dispatch } = useFoodLoop()
  const { now, student } = state
  const [diet, setDiet] = useState<DietFilter>('all')
  const [source, setSource] = useState<'all' | Source>('all')
  const [budget, setBudget] = useState(0)
  const [sort, setSort] = useState<Sort>('best')
  const [fulfilment, setFulfilment] = useState<Fulfilment>('pickup')
  const bagRef = useRef<HTMLDivElement>(null)

  const outletOf = (id: string) => state.outlets.find((o) => o.id === id)!
  const available = state.lots.filter((l) => isBuyable(l, now))
  const shown = available
    .filter((l) => diet === 'all' || l.diet === 'veg' || (diet === 'egg' && l.diet === 'egg'))
    .filter((l) => source === 'all' || l.source === source)
    .filter((l) => !budget || l.price! <= budget)
    .map((lot) => ({ lot, outlet: outletOf(lot.outletId), score: studentScore(lot, outletOf(lot.outletId), student, now) }))
    .sort((a, b) =>
      sort === 'price' ? a.lot.price! - b.lot.price! : sort === 'soon' ? sellUntil(a.lot, now) - sellUntil(b.lot, now) : b.score - a.score)

  const bag = cartLines(state)
  const items = bag.reduce((a, l) => a + l.qty, 0)
  const subtotal = bag.reduce((a, l) => a + l.qty * l.lot.price!, 0)
  const saved = bag.reduce((a, l) => a + l.qty * (l.lot.mrp - l.lot.price!), 0)
  const outlets = new Set(bag.map((l) => l.lot.outletId)).size
  const fee = fulfilment === 'hostel-drop' ? outlets * DROP_FEE : 0
  const orders = state.orders.filter((o) => o.buyer === 'you')

  return (
    <>
      <PageHead
        title="Good food, ending soon"
        sub={<span className="inline-flex items-center gap-1.5"><MapPin size="1rem" aria-hidden />Near {student.hostel}. Surplus from tonight's kitchens and stores, at lower prices.</span>}
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Segmented label="Diet" value={diet} onChange={setDiet} options={[{ value: 'all', label: 'All food' }, { value: 'veg', label: 'Veg' }, { value: 'egg', label: 'Veg and egg' }]} />
        <Segmented label="Source" value={source} onChange={setSource} options={[{ value: 'all', label: 'Everywhere' }, { value: 'restaurant', label: 'Restaurants' }, { value: 'instamart', label: 'Instamart' }]} />
        <select aria-label="Budget" value={budget} onChange={(e) => setBudget(Number(e.target.value))} className="field w-auto">
          <option value={0}>Any price</option><option value={50}>Up to ₹50</option><option value={100}>Up to ₹100</option><option value={150}>Up to ₹150</option>
        </select>
        <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="field w-auto">
          <option value="best">Best match</option><option value="price">Lowest price</option><option value="soon">Ending soonest</option>
        </select>
      </div>

      <div className="grid items-start gap-8 pb-20 lg:grid-cols-[minmax(0,1fr)_21rem] lg:pb-0">
        <div>
          {shown.length === 0 && (
            <Empty>{available.length ? 'Nothing matches these filters. Try a wider budget or diet.' : 'No surplus is on sale right now. Restaurants and Instamart can list more from their dashboards.'}</Empty>
          )}
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map(({ lot, outlet }) => {
              const qty = state.cart[lot.id] ?? 0
              return (
                <li key={lot.id} data-testid={`lot-${lot.id}`} className="panel flex flex-col overflow-hidden">
                  <div className="relative">
                    <FoodArt image={lot.image} className="h-40 w-full p-3" />
                    <span className="absolute top-3 right-3"><Tag tone="solid">{Math.round((1 - lot.price! / lot.mrp) * 100)}% off</Tag></span>
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                  <h3 className="text-lg leading-snug">{lot.title}</h3>
                  <p className="text-sm text-muted">{outlet.name}, {distanceKm(outlet.location, student.location).toFixed(1)} km</p>
                  <div className="mt-2"><DietMark diet={lot.diet} /></div>
                  <p className="mt-1 mb-4 text-xs text-muted">{lot.allergens.length ? `Contains ${lot.allergens.join(', ').toLowerCase()}` : 'No allergens declared'}</p>
                  <div className="mt-auto">
                    <SafeWindow now={now} from={lot.createdAt} until={sellUntil(lot, now)} deadline={sellUntil(lot, now)} verb="Order within" />
                    <div className="mt-4 flex items-end justify-between gap-2">
                      <div>
                        <p><span className="text-xl font-semibold">₹{lot.price}</span> <s className="text-sm text-muted">₹{lot.mrp}</s></p>
                        <p className="text-xs text-muted">{lot.remaining} left</p>
                      </div>
                      {qty > 0
                        ? <Stepper value={Math.min(qty, lot.remaining)} max={lot.remaining} label={lot.title} onChange={(n) => dispatch({ type: 'setCartQty', lotId: lot.id, qty: n })} />
                        : <Button variant="primary" aria-label={`Add ${lot.title}`} onClick={() => dispatch({ type: 'setCartQty', lotId: lot.id, qty: 1 })}>Add</Button>}
                    </div>
                  </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>

        <aside ref={bagRef} className="scroll-mt-32 space-y-8 lg:sticky lg:top-36">
          <Section title="Your bag" count={items}>
            {bag.length === 0 ? <Empty>Add food to reserve it before it runs out.</Empty> : (
              <div className="panel p-4">
                <ul className="space-y-3">
                  {bag.map(({ lot, qty }) => (
                    <li key={lot.id} className="flex items-center justify-between gap-3 text-sm">
                      <div className="min-w-0"><p className="font-semibold">{lot.title}</p><p className="text-muted">₹{lot.price! * qty}</p></div>
                      <Stepper value={qty} max={lot.remaining} label={`${lot.title} in bag`} onChange={(n) => dispatch({ type: 'setCartQty', lotId: lot.id, qty: n })} />
                    </li>
                  ))}
                </ul>
                <fieldset className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
                  <legend className="sr-only">How to get it</legend>
                  {([['pickup', 'Pick it up', 'Free'], ['hostel-drop', 'Drop at hostel gate', `₹${DROP_FEE} per outlet`]] as const).map(([v, label, cost]) => (
                    <label key={v} className="flex min-h-8 items-center gap-2">
                      <input type="radio" name="fulfilment" checked={fulfilment === v} onChange={() => setFulfilment(v)} className="size-4" />
                      {label}<span className="ml-auto text-muted">{cost}</span>
                    </label>
                  ))}
                </fieldset>
                <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
                  <span className="text-sm text-muted">You save ₹{saved}</span>
                  <span className="text-xl font-semibold">₹{subtotal + fee}</span>
                </div>
                <Button variant="primary" className="mt-3 w-full" onClick={() => dispatch({ type: 'checkout', fulfilment })}>Reserve food</Button>
                <p className="mt-2 text-center text-xs text-muted">Demo only. No payment is taken.</p>
              </div>
            )}
          </Section>

          <Section title="Your orders" count={orders.length}>
            {orders.length === 0 && <Empty>Your pickup codes will appear here.</Empty>}
            <ul className="space-y-3">{orders.map((o) => <OrderCard key={o.id} order={o} />)}</ul>
          </Section>
        </aside>
      </div>

      {items > 0 && (
        <button
          type="button" onClick={() => bagRef.current?.scrollIntoView({ block: 'start' })}
          className="fixed inset-x-4 bottom-4 z-20 flex min-h-12 items-center justify-between rounded-xl bg-brand px-4 font-semibold text-white lg:hidden"
        >
          <span className="flex items-center gap-2"><ShoppingBag size="1.125rem" aria-hidden />View bag ({items})</span><span>₹{subtotal + fee}</span>
        </button>
      )}
    </>
  )
}

function OrderCard({ order: o }: { order: Order }) {
  const { state, dispatch } = useFoodLoop()
  const active = o.status === 'placed' || o.status === 'ready'
  return (
    <li className="panel p-4 text-sm">
      <div className="flex items-start justify-between gap-3">
        <p className="font-semibold">{state.outlets.find((x) => x.id === o.outletId)!.name}</p>
        <Tag tone={o.status === 'ready' ? 'brand' : 'neutral'}>{STATUS[o.status]}</Tag>
      </div>
      <p className="mt-1 text-muted">{o.lines.map((l) => `${l.qty} × ${l.title}`).join(', ')}</p>
      {active && (
        <>
          <p className="mt-3 text-xs text-muted">{o.fulfilment === 'pickup' ? 'Show this code at the counter' : 'Show this code at the hostel gate'}</p>
          <p className="text-3xl font-semibold tracking-wide tabular-nums">{o.code}</p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-xs text-muted">Collect by {when(o.collectBy, state.now)}</span>
            {o.status === 'placed' && <Button variant="ghost" onClick={() => dispatch({ type: 'cancelOrder', orderId: o.id })}>Cancel order</Button>}
          </div>
        </>
      )}
    </li>
  )
}
