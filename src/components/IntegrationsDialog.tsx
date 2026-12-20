import { ExternalLink } from 'lucide-react'
import { CAPABILITIES, DOCS } from '../services/integrations'
import { Dialog, Tag } from './ui'

export function IntegrationsDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="What is simulated" onClose={onClose} size="md">
      <p className="text-sm">
        <strong>Everything in this prototype is simulated.</strong> Outlets, NGOs, people, prices and orders are fictional. FoodLoop makes no calls to Swiggy and is not affiliated with it. The recovery engine does run, as a rule-based scoring model on your device.
      </p>
      <h3 className="mt-6 text-base">What Swiggy's official MCP could support</h3>
      <p className="mt-1 text-sm text-muted">Based on the public documentation, read on 20 December 2026.</p>
      <ul className="mt-3 divide-y divide-line rounded-lg border border-line text-sm">
        {CAPABILITIES.map((c) => (
          <li key={c.feature} className="p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">{c.feature}</p>
              {c.tools ? <Tag tone="ngo">Related tools documented</Tag> : <Tag tone="warn">No tools documented</Tag>}
            </div>
            <p className="mt-1 text-muted">{c.note}</p>
            {c.tools && (
              <p className="mt-1.5 text-xs break-words">
                <code>{c.tools.join(', ')}</code>{' '}
                <a href={c.docs} target="_blank" rel="noreferrer" className="font-semibold text-brand underline">Docs</a>
              </p>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-muted">
        Production access is by invitation. The public GitHub readme also says third-party app development is not permitted at this time, so permission should be confirmed with Swiggy before building on it.
      </p>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-brand">
        {([['Builder docs', DOCS.home], ['Access rules', DOCS.access], ['GitHub readme', DOCS.manifest]] as const).map(([label, href]) => (
          <li key={href}><a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline">{label}<ExternalLink size="0.8125rem" aria-hidden /></a></li>
        ))}
      </ul>
    </Dialog>
  )
}
