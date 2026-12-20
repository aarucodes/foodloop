import { useState } from 'react'
import { Plus } from 'lucide-react'
import { LotFormDialog } from '../components/LotFormDialog'
import { OutletOperations } from '../components/OutletOperations'
import { Button, PageHead, Stats } from '../components/ui'
import { useFoodLoop } from '../store/context'

export default function RestaurantDashboard() {
  const { state } = useFoodLoop()
  const restaurants = state.outlets.filter((o) => o.source === 'restaurant')
  const [outletId, setOutletId] = useState(restaurants[0].id)
  const [planLotId, setPlanLotId] = useState<string | null>(null)
  const [logging, setLogging] = useState(false)

  const outlet = restaurants.find((o) => o.id === outletId)!
  const sold = state.orders.filter((o) => o.outletId === outletId && o.status === 'collected').flatMap((o) => o.lines)
  const gifts = state.donations.filter((d) => d.outletId === outletId)
  const served = gifts.filter((d) => d.status === 'distributed').reduce((a, d) => a + d.kg, 0)
  const moving = gifts.filter((d) => d.status === 'accepted' || d.status === 'collected').reduce((a, d) => a + d.kg, 0)
  const unsold = state.lots.filter((l) => l.outletId === outletId && (l.status === 'draft' || l.status === 'listed'))

  return (
    <>
      <PageHead title={outlet.name} sub={`${outlet.kind}, ${outlet.area}. Turn tonight's surplus into sales and meals before it expires.`}>
        <select aria-label="Restaurant" value={outletId} onChange={(e) => { setOutletId(e.target.value); setPlanLotId(null) }} className="field w-auto">
          {restaurants.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
        <Button variant="primary" onClick={() => setLogging(true)}><Plus size="1rem" aria-hidden />Log surplus</Button>
      </PageHead>
      <Stats
        items={[
          { label: 'Recovered sales today', value: `₹${sold.reduce((a, l) => a + l.price * l.qty, 0).toLocaleString('en-IN')}`, note: 'From collected orders' },
          { label: 'Sold to students', value: `${sold.reduce((a, l) => a + l.kg, 0).toFixed(1)} kg` },
          { label: 'Served by NGOs', value: `${served.toFixed(1)} kg`, note: moving > 0 ? `${moving.toFixed(1)} kg more accepted` : undefined },
          { label: 'Still unsold', value: `${unsold.reduce((a, l) => a + l.remaining * l.unitKg, 0).toFixed(1)} kg` },
        ]}
      />
      <OutletOperations outletId={outletId} planLotId={planLotId} onPlan={setPlanLotId} />
      {logging && (
        <LotFormDialog outletId={outletId} onClose={() => setLogging(false)} onCreated={(id) => { setLogging(false); setPlanLotId(id) }} />
      )}
    </>
  )
}
