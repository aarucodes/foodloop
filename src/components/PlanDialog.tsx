import { useState } from 'react'
import { Check, Info } from 'lucide-react'
import { planRecovery, saleCutoff, type Strategy } from '../services/matchingEngine'
import { when } from '../services/time'
import { useFoodLoop } from '../store/context'
import type { SurplusLot } from '../types'
import { Button, Dialog, Segmented } from './ui'

const STRATEGIES: { value: Strategy; label: string }[] = [
  { value: 'balanced', label: 'Recommended split' },
  { value: 'sell', label: 'Sell all' },
  { value: 'donate', label: 'Donate all' },
]

export function PlanDialog({ lot, onClose }: { lot: SurplusLot; onClose: () => void }) {
  const { state, dispatch } = useFoodLoop()
  const [price, setPrice] = useState(lot.price ?? undefined)
  const [strategy, setStrategy] = useState<Strategy>('balanced')
  const [autoDonate, setAutoDonate] = useState(lot.autoDonate)

  const outlet = state.outlets.find((o) => o.id === lot.outletId)!
  const plan = planRecovery(lot, outlet, state.ngos, state.donations, state.now, { price, strategy })
  const saleOpen = state.now < saleCutoff(lot)
  const actionable = lot.remaining > 0 && state.now < lot.expiresAt && (saleOpen || plan.donateQty > 0)

  const parts = [
    { key: 'sell', label: 'Likely to sell', qty: plan.sellQty, color: 'bg-student' },
    { key: 'donate', label: 'Offer to NGOs', qty: plan.donateQty, color: 'bg-ngo' },
    { key: 'open', label: saleOpen ? 'Listed, may not sell' : 'No safe route', qty: plan.uncoveredQty, color: 'bg-lost' },
  ].filter((p) => p.qty > 0)

  const confirm = () => {
    dispatch({ type: 'applyPlan', lotId: lot.id, price: plan.price, allocations: plan.allocations, autoDonate })
    onClose()
  }

  return (
    <Dialog title={`Recovery plan: ${lot.title}`} onClose={onClose} wide>
      <p className="text-sm text-muted">
        {lot.remaining} {lot.remaining === 1 ? 'unit' : 'units'}, {(lot.remaining * lot.unitKg).toFixed(1)} kg. Safe until {when(lot.expiresAt, state.now)}.
      </p>

      <div className="mt-4">
        <Segmented label="Strategy" value={strategy} options={STRATEGIES} onChange={setStrategy} />
      </div>

      <div className="mt-5 flex h-7 gap-0.5" role="img" aria-label={parts.map((p) => `${p.label}: ${p.qty}`).join(', ')}>
        {parts.map((p) => <div key={p.key} className={`rounded ${p.color}`} style={{ flexGrow: p.qty }} />)}
      </div>
      <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-3">
        {parts.map((p) => (
          <div key={p.key}>
            <dt className="flex items-center gap-2 text-sm text-muted"><span className={`size-2.5 rounded-sm ${p.color}`} />{p.label}</dt>
            <dd className="text-2xl font-semibold">{p.qty}</dd>
          </div>
        ))}
        <div className="sm:ml-auto">
          <dt className="text-sm text-muted">Expected sales</dt>
          <dd className="text-2xl font-semibold">₹{plan.expectedRevenue.toLocaleString('en-IN')}</dd>
        </div>
      </dl>

      {saleOpen && strategy !== 'donate' && (
        <div className="mt-6">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="price" className="text-sm font-semibold">Student price</label>
            <span className="text-sm text-muted"><strong className="text-lg text-ink">₹{plan.price}</strong> <s>₹{lot.mrp}</s></span>
          </div>
          <input
            id="price" type="range" min={lot.floorPrice} max={lot.mrp} step={1} value={plan.price}
            onChange={(e) => setPrice(Number(e.target.value))} className="mt-1 h-8 w-full"
          />
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Your floor ₹{lot.floorPrice}</span>
            {plan.price !== plan.suggestedPrice && (
              <button type="button" className="min-h-8 font-semibold text-brand underline" onClick={() => setPrice(undefined)}>
                Use suggested ₹{plan.suggestedPrice}
              </button>
            )}
          </div>
        </div>
      )}

      <h3 className="mt-6 text-base">Why this plan</h3>
      <ul className="mt-2 space-y-2 text-sm">
        {plan.reasons.map((r) => (
          <li key={r} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-good" aria-hidden />{r}</li>
        ))}
      </ul>

      <h3 className="mt-6 text-base">NGO matches</h3>
      <ul className="mt-2 divide-y divide-line rounded-lg border border-line">
        {plan.matches.map((m) => {
          const alloc = plan.allocations.find((a) => a.ngoId === m.ngo.id)
          return (
            <li key={m.ngo.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3 py-2.5 text-sm">
              <div className="min-w-0">
                <p className="font-semibold">{m.ngo.name}</p>
                <p className="text-xs text-muted">
                  {m.blockedBy ?? `${m.km.toFixed(1)} km, about ${m.eta} min. ${m.parts.map((p) => `${p.label} ${p.points}/${p.max}`).join(', ')}`}
                </p>
              </div>
              <p className="shrink-0 font-semibold">
                {m.blockedBy ? <span className="font-medium text-muted">Not eligible</span> : <>{alloc && <span className="mr-3 text-ngo">Gets {alloc.qty}</span>}{m.score}/100</>}
              </p>
            </li>
          )
        })}
      </ul>

      <label className="mt-5 flex items-start gap-3 text-sm">
        <input type="checkbox" checked={autoDonate} onChange={(e) => setAutoDonate(e.target.checked)} className="mt-0.5 size-4" />
        Offer unsold food to NGOs automatically before the safe window closes
      </label>

      <p className="mt-5 flex gap-2 rounded-lg bg-canvas p-3 text-xs text-muted">
        <Info size={15} className="shrink-0" aria-hidden />
        This is a rule-based scoring model using assumed demand rates. It is not a trained model or an LLM. You make the final decision.
      </p>

      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button onClick={onClose}>Decide later</Button>
        <Button variant="primary" disabled={!actionable} onClick={confirm}>Apply plan</Button>
      </div>
    </Dialog>
  )
}
