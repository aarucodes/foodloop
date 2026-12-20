import { useState } from 'react'
import { HandHeart, ShoppingBag, Tag as TagIcon, Trash2 } from 'lucide-react'
import { OutcomeChart } from '../components/OutcomeChart'
import { Empty, PageHead, Section, Segmented, Stats } from '../components/ui'
import { DEFAULT_ASSUMPTIONS, rescueRate, todayImpact } from '../services/impact'
import { HISTORY, HISTORY_MONEY } from '../services/mockData'
import { when } from '../services/time'
import { useFoodLoop } from '../store/context'

const FEED_ICON = { sale: ShoppingBag, donation: HandHeart, listing: TagIcon, loss: Trash2 }
const rupees = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`
const percent = (n: number | null) => (n === null ? 'No data yet' : `${Math.round(n * 100)}%`)

export default function ImpactDashboard() {
  const { state } = useFoodLoop()
  const [range, setRange] = useState<'today' | 'fortnight'>('today')
  const [a, setA] = useState(DEFAULT_ASSUMPTIONS)

  const today = todayImpact(state)
  const days = [...HISTORY, { label: 'Today', students: today.studentsKg, ngos: today.ngosKg, lost: today.lostKg }]
  const past = range === 'fortnight' ? HISTORY : []
  const sum = (k: 'students' | 'ngos' | 'lost') => past.reduce((t, d) => t + d[k], 0)
  const t = { studentsKg: today.studentsKg + sum('students'), ngosKg: today.ngosKg + sum('ngos'), lostKg: today.lostKg + sum('lost') }
  const rescued = t.studentsKg + t.ngosKg
  const money = range === 'fortnight' ? HISTORY_MONEY : { revenue: 0, savings: 0 }

  return (
    <>
      <PageHead title="Impact" sub="Food counts as rescued only once it has been collected by a student or served by an NGO.">
        <Segmented label="Period" value={range} onChange={setRange} options={[{ value: 'today', label: 'Today, live' }, { value: 'fortnight', label: '14 days' }]} />
      </PageHead>

      <div className="mb-6">
        <p className="text-6xl font-semibold tracking-tight" data-testid="rescued">{rescued.toFixed(1)} kg</p>
        <p className="mt-1 text-muted">
          rescued {range === 'today' ? `today, with ${today.pendingKg.toFixed(1)} kg still on its way` : 'in 14 days. The 13 earlier days are simulated history.'}
        </p>
      </div>

      <Stats
        items={[
          { label: 'Rescue rate', value: percent(rescueRate(t)), note: `${t.lostKg.toFixed(1)} kg lost` },
          { label: 'Meal equivalents', value: Math.round(rescued / a.kgPerMeal).toLocaleString('en-IN'), note: 'Estimate' },
          { label: 'Emissions avoided', value: `${Math.round(rescued * a.co2PerKg).toLocaleString('en-IN')} kg CO₂e`, note: 'Estimate' },
          { label: 'Recovered by outlets', value: rupees(today.revenue + money.revenue), note: `Students saved ${rupees(today.savings + money.savings)}` },
        ]}
      />

      <div className="mb-10"><Section title="Where surplus food went"><OutcomeChart days={days} /></Section></div>

      <div className="grid items-start gap-8 lg:grid-cols-2">
        <div className="min-w-0 space-y-8">
          <Section title="Today by source">
            <div className="panel relative overflow-x-auto">
              <table className="w-full text-sm tabular-nums">
                <thead className="border-b border-line text-left text-muted"><tr>{['Source', 'Students', 'NGOs', 'Lost', 'Rescue rate'].map((h, i) => <th key={h} className={`px-4 py-3 font-medium ${i ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-line">
                  {(['restaurant', 'instamart'] as const).map((s) => {
                    const i = todayImpact(state, s)
                    return (
                      <tr key={s}>
                        <td className="px-4 py-3 font-semibold">{s === 'restaurant' ? 'Restaurants' : 'Instamart'}</td>
                        {[i.studentsKg, i.ngosKg, i.lostKg].map((n, k) => <td key={k} className="px-4 py-3 text-right">{n.toFixed(1)} kg</td>)}
                        <td className="px-4 py-3 text-right">{percent(rescueRate(i))}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Section>

          <Section title="Assumptions behind the estimates">
            <div className="panel space-y-5 p-5 text-sm">
              <label className="block">
                <span className="flex justify-between"><span className="font-semibold">Food per meal</span><span>{a.kgPerMeal.toFixed(2)} kg</span></span>
                <input type="range" min={0.25} max={0.7} step={0.01} value={a.kgPerMeal} onChange={(e) => setA({ ...a, kgPerMeal: Number(e.target.value) })} className="mt-1 h-8 w-full" />
              </label>
              <label className="block">
                <span className="flex justify-between"><span className="font-semibold">Emissions per kg of food wasted</span><span>{a.co2PerKg.toFixed(1)} kg CO₂e</span></span>
                <input type="range" min={1} max={5} step={0.1} value={a.co2PerKg} onChange={(e) => setA({ ...a, co2PerKg: Number(e.target.value) })} className="mt-1 h-8 w-full" />
              </label>
              <p className="text-muted">The 2.5 starting value is our estimate from global totals in the FAO's 2013 Food Wastage Footprint report. 0.42 kg per meal is a food-redistribution convention. Actual values vary by food.</p>
            </div>
          </Section>
        </div>

        <Section title="Activity">
          {state.activity.length === 0 ? <Empty>Nothing has happened yet.</Empty> : (
            <ol className="panel max-h-[32rem] divide-y divide-line overflow-y-auto text-sm" tabIndex={0} aria-label="Activity feed">
              {state.activity.map((x) => {
                const Icon = FEED_ICON[x.kind]
                return (
                  <li key={x.id} className="flex gap-3 px-4 py-3">
                    <Icon size="1rem" className="mt-0.5 shrink-0 text-muted" aria-hidden />
                    <span className="flex-1">{x.text}</span>
                    <time className="shrink-0 text-muted tabular-nums">{when(x.at, state.now)}</time>
                  </li>
                )
              })}
            </ol>
          )}
        </Section>
      </div>
    </>
  )
}
