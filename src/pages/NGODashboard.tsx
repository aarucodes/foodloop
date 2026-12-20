import { useState } from 'react'
import { Snowflake } from 'lucide-react'
import { FoodArt } from '../components/FoodArt'
import { Button, Dialog, DietMark, Empty, PageHead, Section, Tag } from '../components/ui'
import { DEFAULT_ASSUMPTIONS } from '../services/impact'
import { distanceKm, openCapacityKg, pickupEta } from '../services/matchingEngine'
import { when } from '../services/time'
import { useFoodLoop } from '../store/context'
import type { Donation, DonationStatus } from '../types'

const CHECKS = ['Temperature is right for how it was stored', 'Packaging is sealed and undamaged', 'Label shows contents, allergens and time']

const PAST: Partial<Record<DonationStatus, string>> = {
  distributed: 'Served', declined: 'Declined', rejected: 'Failed safety check', expired: 'Lapsed',
}

export default function NGODashboard() {
  const { state, dispatch } = useFoodLoop()
  const [ngoId, setNgoId] = useState(state.ngos[0].id)
  const [checking, setChecking] = useState<string | null>(null)

  const ngo = state.ngos.find((n) => n.id === ngoId)!
  const mine = state.donations.filter((d) => d.ngoId === ngoId)
  const by = (s: DonationStatus) => mine.filter((d) => d.status === s)
  const past = mine.filter((d) => PAST[d.status])
  const held = ngo.capacityKg - openCapacityKg(ngo, state.donations)
  const checkItem = mine.find((d) => d.id === checking && d.status === 'accepted')

  return (
    <>
      <PageHead title={ngo.name} sub={`${ngo.serves}, ${ngo.area}. ${ngo.vegOnly ? 'Vegetarian food only' : 'All food accepted'}, ${ngo.coldStorage ? 'has cold storage' : 'no cold storage'}.`}>
        <select aria-label="NGO" value={ngoId} onChange={(e) => setNgoId(e.target.value)} className="field w-auto">
          {state.ngos.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
        </select>
      </PageHead>

      <div className="panel mb-8 flex flex-wrap items-center gap-x-10 gap-y-4 p-5">
        <div className="min-w-60 flex-1">
          <div className="flex justify-between gap-3 text-sm"><span className="font-semibold">Tonight's capacity</span><span className="text-muted">{held.toFixed(1)} of {ngo.capacityKg} kg held</span></div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-ngo/20" role="meter" aria-label="Capacity held" aria-valuemin={0} aria-valuemax={ngo.capacityKg} aria-valuenow={Math.round(held)}>
            <div className="h-full rounded-full bg-ngo" style={{ width: `${(held / ngo.capacityKg) * 100}%` }} />
          </div>
        </div>
        <label className="flex min-h-10 items-center gap-3 text-sm font-semibold">
          <input type="checkbox" className="size-4" checked={ngo.accepting} onChange={() => dispatch({ type: 'toggleAccepting', ngoId })} />
          Accepting new offers
        </label>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-3">
        <Section title="New offers" count={by('offered').length}>
          {by('offered').length === 0 && <Empty>No offers are waiting. New ones arrive as outlets plan their surplus.</Empty>}
          <ul className="space-y-3">
            {by('offered').map((d) => (
              <DonationCard key={d.id} d={d}>
                <div className="flex gap-2">
                  <Button variant="primary" className="flex-1" onClick={() => dispatch({ type: 'acceptDonation', donationId: d.id })}>Accept</Button>
                  <Button onClick={() => dispatch({ type: 'declineDonation', donationId: d.id })}>Decline</Button>
                </div>
              </DonationCard>
            ))}
          </ul>
        </Section>

        <Section title="To collect" count={by('accepted').length}>
          {by('accepted').length === 0 && <Empty>Accepted food will appear here for pickup.</Empty>}
          <ul className="space-y-3">
            {by('accepted').map((d) => (
              <DonationCard key={d.id} d={d}>
                <Button variant="primary" className="w-full" onClick={() => setChecking(d.id)}>Start safety check</Button>
              </DonationCard>
            ))}
          </ul>
        </Section>

        <Section title="To serve" count={by('collected').length}>
          {by('collected').length === 0 && <Empty>Collected food will appear here until it is served.</Empty>}
          <ul className="space-y-3">{by('collected').map((d) => <DonationCard key={d.id} d={d}><ServeForm d={d} /></DonationCard>)}</ul>
        </Section>
      </div>

      {past.length > 0 && (
        <div className="mt-10">
          <Section title="History" count={past.length}>
            <ul className="panel divide-y divide-line text-sm">
              {past.map((d) => (
                <li key={d.id} className="flex flex-wrap justify-between gap-x-4 gap-y-1 px-4 py-3">
                  <span><strong className="font-semibold">{d.title}</strong>, {d.kg.toFixed(1)} kg</span>
                  <span className="text-muted">{PAST[d.status]}{d.status === 'distributed' && ` to ${d.peopleServed} people`}</span>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      )}

      {checkItem && <SafetyCheck key={checkItem.id} d={checkItem} onClose={() => setChecking(null)} />}
    </>
  )
}

function DonationCard({ d, children }: { d: Donation; children: React.ReactNode }) {
  const { state } = useFoodLoop()
  const outlet = state.outlets.find((o) => o.id === d.outletId)!
  const km = distanceKm(outlet.location, state.ngos.find((n) => n.id === d.ngoId)!.location)
  return (
    <li className="panel p-4 text-sm">
      <div className="flex gap-3">
        <FoodArt image={d.image} className="h-14 w-18 rounded-lg" />
        <div>
          <p className="font-semibold">{d.qty} × {d.title}</p>
          <p className="text-muted">{d.kg.toFixed(1)} kg from {outlet.name}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <DietMark diet={d.diet} />
        {d.storage === 'chilled' && <Tag tone="ngo"><Snowflake size="0.75rem" aria-hidden />Keep chilled</Tag>}
      </div>
      <p className="mt-1.5 text-xs text-muted">{d.allergens.length ? `Contains ${d.allergens.join(', ').toLowerCase()}` : 'No allergens declared'}</p>
      <p className="mt-1.5 mb-4 text-muted">{km.toFixed(1)} km, about {pickupEta(km)} min away. Serve by <strong className="font-semibold text-ink">{when(d.expiresAt, state.now)}</strong>.</p>
      {children}
    </li>
  )
}

function ServeForm({ d }: { d: Donation }) {
  const { dispatch } = useFoodLoop()
  const [people, setPeople] = useState(String(Math.max(1, Math.round(d.kg / DEFAULT_ASSUMPTIONS.kgPerMeal))))
  const valid = Number.isInteger(Number(people)) && Number(people) > 0
  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(e) => { e.preventDefault(); if (valid) dispatch({ type: 'distributeDonation', donationId: d.id, peopleServed: Number(people) }) }}
    >
      <label className="min-w-0 flex-1 space-y-1"><span className="font-semibold">People served</span>
        <input type="number" min={1} max={2000} value={people} onChange={(e) => setPeople(e.target.value)} className="field" />
      </label>
      <Button type="submit" variant="primary" disabled={!valid}>Mark served</Button>
    </form>
  )
}

function SafetyCheck({ d, onClose }: { d: Donation; onClose: () => void }) {
  const { dispatch } = useFoodLoop()
  const [done, setDone] = useState<string[]>([])
  const finish = (safe: boolean) => { dispatch({ type: 'collectDonation', donationId: d.id, safe }); onClose() }
  return (
    <Dialog title="Safety check at pickup" onClose={onClose}>
      <p className="text-sm text-muted">{d.qty} × {d.title}. Confirm every point before you take the food.</p>
      <ul className="mt-4 space-y-1">
        {CHECKS.map((c) => (
          <li key={c}>
            <label className="flex min-h-10 items-center gap-3 text-sm">
              <input type="checkbox" className="size-4" checked={done.includes(c)} onChange={(e) => setDone(e.target.checked ? [...done, c] : done.filter((x) => x !== c))} />{c}
            </label>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button variant="danger" onClick={() => finish(false)}>Reject as unsafe</Button>
        <Button variant="primary" disabled={done.length < CHECKS.length} onClick={() => finish(true)}>Passed, collect food</Button>
      </div>
    </Dialog>
  )
}
