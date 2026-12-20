import { useState } from 'react'
import { TriangleAlert } from 'lucide-react'
import { FoodArt } from '../components/FoodArt'
import { OutletOperations } from '../components/OutletOperations'
import { Button, Empty, PageHead, Section, Segmented, Stats, Tag } from '../components/ui'
import { atRiskUnits, saleCutoff } from '../services/matchingEngine'
import { duration } from '../services/time'
import { newLotId, useFoodLoop } from '../store/context'

export default function InstamartDashboard() {
  const { state, dispatch } = useFoodLoop()
  const store = state.outlets.find((o) => o.source === 'instamart')!
  const [view, setView] = useState<'risk' | 'all'>('risk')
  const [planLotId, setPlanLotId] = useState<string | null>(null)

  const rows = state.batches
    .filter((b) => b.outletId === store.id && Math.floor(b.qty) > 0)
    .map((b) => ({ b, risk: atRiskUnits(b, state.now) }))
    .sort((x, y) => y.risk * y.b.mrp - x.risk * x.b.mrp)
  const risky = rows.filter((r) => r.risk > 0)
  const shown = view === 'risk' ? risky : rows
  const soldValue = state.orders.filter((o) => o.outletId === store.id && o.status === 'collected').flatMap((o) => o.lines).reduce((a, l) => a + l.price * l.qty, 0)

  const release = (batchId: string, qty: number) => {
    const id = newLotId()
    dispatch({ type: 'releaseBatch', id, batchId, qty })
    setPlanLotId(id)
  }

  return (
    <>
      <PageHead title="Instamart inventory" sub="Find batches that regular sales will not clear in time, and release only the units at risk." />
      <Stats
        items={[
          { label: 'Batches at risk', value: `${risky.length} of ${rows.length}` },
          { label: 'Stock value at risk', value: `₹${risky.reduce((a, r) => a + r.risk * r.b.mrp, 0).toLocaleString('en-IN')}`, note: 'At regular price' },
          { label: 'Weight at risk', value: `${risky.reduce((a, r) => a + r.risk * r.b.unitKg, 0).toFixed(1)} kg` },
          { label: 'Recovered sales today', value: `₹${soldValue.toLocaleString('en-IN')}` },
        ]}
      />

      <div className="mb-10">
        <Section title="Expiry watch">
          <div className="mb-3">
            <Segmented label="Batches shown" value={view} onChange={setView} options={[{ value: 'risk', label: 'At risk' }, { value: 'all', label: 'All batches' }]} />
          </div>
          {shown.length === 0 ? <Empty>No batches are at risk. Regular sales should clear everything in time.</Empty> : (
            <div className="panel relative overflow-x-auto">
              <table className="w-full min-w-[46rem] text-sm">
                <thead className="border-b border-line text-left text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Product</th>
                    <th className="px-3 py-3 text-right font-medium">In stock</th>
                    <th className="px-3 py-3 text-right font-medium">Sells per day</th>
                    <th className="px-3 py-3 text-right font-medium">Expires in</th>
                    <th className="px-3 py-3 text-right font-medium">At risk</th>
                    <th className="px-4 py-3"><span className="sr-only">Action</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {shown.map(({ b, risk }) => (
                    <tr key={b.id}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <FoodArt image={b.image} className="h-14 w-18 rounded-lg" />
                          <div><p className="font-semibold">{b.title}</p><p className="text-xs text-muted">{b.sku}, ₹{b.mrp}</p></div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">{Math.floor(b.qty)}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{b.dailyVelocity}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{duration(b.expiresAt - state.now)}</td>
                      <td className="px-3 py-3 text-right">
                        {risk > 0 ? <Tag tone="warn"><TriangleAlert size="0.75rem" aria-hidden />{risk} units</Tag> : <span className="text-muted">None</span>}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {risk > 0 && (state.now < saleCutoff(b)
                          ? <Button variant="primary" onClick={() => release(b.id, risk)}>Release {risk}</Button>
                          : <span className="text-xs text-muted">Too close to expiry</span>)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      </div>

      <OutletOperations outletId={store.id} planLotId={planLotId} onPlan={setPlanLotId} />
    </>
  )
}
