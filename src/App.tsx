import { useEffect, useState, useSyncExternalStore, type ComponentType } from 'react'
import { ChartColumn, CircleCheck, FlaskConical, HandHeart, RotateCcw, ShoppingBag, Store, TriangleAlert, Warehouse, X, type LucideIcon } from 'lucide-react'
import { IntegrationsDialog } from './components/IntegrationsDialog'
import { Button } from './components/ui'
import ImpactDashboard from './pages/ImpactDashboard'
import InstamartDashboard from './pages/InstamartDashboard'
import NGODashboard from './pages/NGODashboard'
import RestaurantDashboard from './pages/RestaurantDashboard'
import StudentDashboard from './pages/StudentDashboard'
import { clock, DAY } from './services/time'
import { useFoodLoop } from './store/context'

const ROUTES: { path: string; label: string; icon: LucideIcon; Page: ComponentType }[] = [
  { path: '#/students', label: 'Students', icon: ShoppingBag, Page: StudentDashboard },
  { path: '#/restaurants', label: 'Restaurants', icon: Store, Page: RestaurantDashboard },
  { path: '#/instamart', label: 'Instamart', icon: Warehouse, Page: InstamartDashboard },
  { path: '#/ngos', label: 'NGOs', icon: HandHeart, Page: NGODashboard },
  { path: '#/impact', label: 'Impact', icon: ChartColumn, Page: ImpactDashboard },
]

const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}

export default function App() {
  const { state, dispatch } = useFoodLoop()
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  const route = ROUTES.find((r) => r.path === hash) ?? ROUTES[0]
  const [about, setAbout] = useState(false)
  const day = Math.floor(state.now / DAY)

  // Braces matter: newer Chrome returns a promise here, which React would call as a cleanup.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [route.path])

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex max-w-[88rem] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 pt-3 sm:px-6">
          <a href="#/students" className="flex items-center gap-2 font-display text-xl font-bold tracking-tight"><img src="/favicon.svg" alt="" className="size-7" />FoodLoop</a>
          <div className="flex flex-wrap items-center gap-1">
            <button type="button" onClick={() => setAbout(true)} className="mr-2 inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-warn-soft px-3 text-sm font-semibold text-warn">
              <FlaskConical size="0.9375rem" aria-hidden />Simulated data
            </button>
            <p className="mr-1 text-sm font-semibold tabular-nums" aria-label="Simulated time" data-testid="clock">{clock(state.now)}{day > 0 && `, day ${day + 1}`}</p>
            <Button variant="ghost" className="px-2.5" aria-label="Move the clock forward 15 minutes" onClick={() => dispatch({ type: 'tick', minutes: 15 })}>+15 min</Button>
            <Button variant="ghost" className="px-2.5" aria-label="Move the clock forward 1 hour" onClick={() => dispatch({ type: 'tick', minutes: 60 })}>+1 h</Button>
            <Button variant="ghost" className="px-2.5" aria-label="Restart the demo" title="Restart the demo" onClick={() => dispatch({ type: 'reset' })}><RotateCcw size="1rem" aria-hidden /></Button>
          </div>
        </div>
        <nav aria-label="Dashboards" className="mx-auto flex max-w-[88rem] overflow-x-auto px-2 sm:px-4">
          {ROUTES.map(({ path, label, icon: Icon }) => (
            <a
              key={path} href={path} aria-current={path === route.path ? 'page' : undefined}
              className={`flex min-h-11 items-center gap-2 border-b-2 px-3 text-sm font-semibold whitespace-nowrap ${path === route.path ? 'border-brand text-ink' : 'border-transparent text-muted hover:text-ink'}`}
            >
              <Icon size="1rem" aria-hidden className="max-sm:hidden" />{label}
            </a>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-[88rem] px-4 py-8 sm:px-6"><route.Page /></main>

      <Toast />
      {about && <IntegrationsDialog onClose={() => setAbout(false)} />}
    </>
  )
}

function Toast() {
  const { state: { notice }, dispatch } = useFoodLoop()
  const id = notice?.id
  useEffect(() => {
    if (id === undefined) return
    const timer = setTimeout(() => dispatch({ type: 'dismissNotice', id }), 5000)
    return () => clearTimeout(timer)
  }, [id, dispatch])

  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-20 z-40 flex justify-center lg:bottom-6">
      {notice && (
        <div className="pointer-events-auto flex max-w-lg items-center gap-3 rounded-xl bg-ink py-2 pr-2 pl-4 text-sm text-white">
          {notice.tone === 'good' ? <CircleCheck size="1.125rem" className="shrink-0" aria-hidden /> : <TriangleAlert size="1.125rem" className="shrink-0 text-amber-300" aria-hidden />}
          {notice.text}
          <button type="button" aria-label="Dismiss" onClick={() => dispatch({ type: 'dismissNotice', id: notice.id })} className="grid size-9 shrink-0 place-items-center rounded-lg hover:bg-white/10"><X size="1rem" /></button>
        </div>
      )}
    </div>
  )
}
