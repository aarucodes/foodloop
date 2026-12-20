import { useState } from 'react'
import { Check, Info } from 'lucide-react'
import { planRecovery, saleCutoff, type Strategy } from '../services/matchingEngine'
import { when } from '../services/time'
import { useFoodLoop } from '../store/context'
import type { SurplusLot } from '../types'
import { FoodArt } from './FoodArt'
import { Button, Dialog, Segmented } from './ui'

const STRATEGIES: { value: Strategy; label: string }[] = [
  { value: 'balanced', label: 'Recommended split' },
  { value: 'sell', label: 'Sell all' },
  { value: 'donate', label: 'Donate all' },
]

const units = (n: number) => `${n} ${n === 1 ? 'unit' : 'units'}`

export function PlanDialog({ lot, onClose }: { lot: SurplusLot; onClose: () => void }) {
  const { state, dispatch } = useFoodLoop()
  const [price, setPrice] = useState(lot.price ?? undefined)
  const [strategy, setStrategy] = useState<Strategy>('balanced')
  const [autoDonate, setAutoDonate] = useState(lot.autoDonate)

  const outlet = state.outlets.find((o) => o.id === lot.outletId)!
  const plan = planRecovery(lot, outlet, state.ngos, state.donations, state.now, { price, strategy, autoDonate })
  const saleOpen = state.now < saleCutoff(lot)
  const actionable = lot.remaining > 0 && state.now < lot.expiresAt && (saleOpen || plan.donateQty > 0)

  const parts = [
    { key: 'sell', label: 'Forecast to sell', qty: plan.sellQty, color: 'bg-student' },
    { key: 'donate', label: 'Offer to NGOs', qty: plan.donateQty, color: 'bg-ngo' },
    { key: 'open', label: saleOpen ? 'Listed, may not sell' : 'No safe route', qty: plan.uncoveredQty, color: 'bg-lost' },
  ].filter((p) => p.qty > 0)

  const confirm = () => {
    dispatch({ type: 'applyPlan', lotId: lot.id, price: plan.price, allocations: plan.allocations, autoDonate })
    onClose()
  }

  const footer = (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" checked={autoDonate} onChange={(e) => setAutoDonate(e.target.checked)} className="mt-0.5 size-4" />
        Offer unsold food to NGOs automatically at the cut-off
      </label>
      <div className="ml-auto flex gap-2">
        <Button onClick={onClose}>Decide later</Button>
        <Button variant="primary" disabled={!actionable} onClick={confirm}>Apply plan</Button>
      </div>
    </div>
  )

  return (
    <Dialog title={`Recovery plan: ${lot.title}`} onClose={onClose} size="lg" footer={footer}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <FoodArt image={lot.image} className="h-12 w-16 rounded-lg" />
          <p><strong className="font-semibold">{units(lot.remaining)}, {(lot.remaining * lot.unitKg).toFixed(1)} kg</strong><br /><span className="text-sm text-muted">Safe until {when(lot.expiresAt, state.now)}</span></p>
        </div>
        <Segmented label="Strategy" value={strategy} options={STRATEGIES} onChange={setStrategy} />
      </div>

      <div className="mt-4 flex h-7 gap-0.5" role="img" aria-label={parts.map((p) => `${p.label}: ${p.qty}`).join(', ')}>
        {parts.map((p) => <div key={p.key} className={`rounded ${p.color}`} style={{ flexGrow: p.qty }} />)}
      </div>
      <dl className="mt-3 flex flex-wrap gap-x-10 gap-y-3" data-testid="split">
        {parts.map((p) => (
          <div key={p.key}>
            <dt className="flex items-center gap-2 text-sm text-muted"><span className={`size-2.5 rounded-sm ${p.color}`} />{p.label}</dt>
            <dd><span className="text-3xl font-semibold">{p.qty}</span> <span className="text-sm text-muted">{(p.qty * lot.unitKg).toFixed(1)} kg</span></dd>
          </div>
        ))}
        <div className="sm:ml-auto sm:text-right">
          <dt className="text-sm text-muted">Forecast sales value</dt>
          <dd className="text-3xl font-semibold">₹{plan.expectedRevenue.toLocaleString('en-IN')}</dd>
        </div>
      </dl>

      <div className="mt-5 grid gap-x-8 gap-y-5 lg:grid-cols-2">
        <div>
          {saleOpen && strategy !== 'donate' && (
            <div className="mb-4">
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor="price" className="font-semibold">Student price</label>
                <span className="text-sm text-muted"><strong className="text-xl text-ink">₹{plan.price}</strong> <s>₹{lot.mrp}</s></span>
              </div>
              <input
                id="price" type="range" min={lot.floorPrice} max={lot.mrp} step={1} value={plan.price}
                onChange={(e) => setPrice(Number(e.target.value))} className="h-7 w-full"
              />
              <div className="flex min-h-6 items-center justify-between text-xs text-muted">
                <span>Your lowest price ₹{lot.floorPrice}</span>
                {plan.price !== plan.suggestedPrice && (
                  <button type="button" className="font-semibold text-brand underline" onClick={() => setPrice(undefined)}>
                    Use suggested ₹{plan.suggestedPrice}
                  </button>
                )}
              </div>
            </div>
          )}
          <h3 className="text-base">Why this plan</h3>
          <ul className="mt-2 space-y-2 text-sm">
            {plan.reasons.map((r) => (
              <li key={r} className="flex gap-2"><Check size="1rem" className="mt-0.5 shrink-0 text-good" aria-hidden />{r}</li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-base">NGO matches</h3>
          <ul className="mt-2 divide-y divide-line rounded-lg border border-line">
            {plan.matches.map((m) => {
              const alloc = plan.allocations.find((a) => a.ngoId === m.ngo.id)
              return (
                <li key={m.ngo.id} className="px-3 py-2 text-sm">
                  <p className="flex items-baseline justify-between gap-3 font-semibold">
                    <span>{m.ngo.name}</span>
                    <span className="shrink-0">
                      {m.blockedBy ? <span className="font-medium text-muted">Not eligible</span> : <>{alloc && <span className="mr-3 text-ngo">Gets {alloc.qty}</span>}{m.score}/100</>}
                    </span>
                  </p>
                  <p className="text-xs text-muted">{m.blockedBy ?? `${m.km.toFixed(1)} km, about ${m.eta} min`}</p>
                  {!m.blockedBy && <p className="text-xs text-muted">{m.parts.map((p) => `${p.label} ${p.points}/${p.max}`).join(', ')}</p>}
                </li>
              )
            })}
          </ul>
          <p className="mt-3 flex gap-2 text-xs text-muted">
            <Info size="1rem" className="shrink-0" aria-hidden />
            Simulated data. The plan comes from rules and assumed demand, not a trained model or an LLM. You decide.
          </p>
        </div>
      </div>
    </Dialog>
  )
}
