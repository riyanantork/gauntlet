import { ExternalLink } from 'lucide-react'
import { Page } from '@/components/Layout'
import { useFeeBps } from '@/hooks/data'
import { addrUrl, ESCROW_ADDRESS } from '@/lib/escrow'
import { STAGES } from '@/lib/lifecycle'

const STEPS = ['Lock the prize', 'Collect entries', 'Score and pay']

export default function HowItWorks() {
  const fee = useFeeBps()
  const rules: [string, React.ReactNode][] = [
    ['Escrow', (
      <a href={addrUrl(ESCROW_ADDRESS)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-lime">
        Held by the contract on Arc Testnet <ExternalLink size={12} />
      </a>
    )],
    ['Fee', `${(fee / 100).toFixed(fee % 100 ? 2 : 0)}%, charged on top of the prize`],
    ['Ties', 'The earlier entry ranks higher'],
    ['Silent host', 'Anyone can settle 14 days after the deadline'],
    ['Entering', 'Free, network fee only'],
    ['Featured bounties', 'Examples. Entries are stored on your device'],
  ]
  return (
    <Page className="space-y-10">
      <h1 className="t-page">How it works</h1>

      <ol className="grid gap-px overflow-hidden rounded-xl border border-edge bg-edge sm:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s} className="flex items-baseline gap-3 bg-panel px-4 py-4">
            <span className="fig text-sm text-mute">{i + 1}</span>
            <span className="text-sm">{s}</span>
          </li>
        ))}
      </ol>

      <section>
        <h2 className="t-section mb-3">Stages</h2>
        <dl className="divide-y divide-edge overflow-hidden rounded-xl border border-edge bg-panel">
          {STAGES.map((s) => (
            <div key={s.id} className="grid grid-cols-[8rem_1fr] gap-3 px-4 py-3 text-sm">
              <dt>{s.label}</dt>
              <dd className="text-mute">{s.hint}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2 className="t-section mb-3">Rules</h2>
        <dl className="divide-y divide-edge overflow-hidden rounded-xl border border-edge bg-panel">
          {rules.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[8rem_1fr] gap-3 px-4 py-3 text-sm">
              <dt>{k}</dt>
              <dd className="text-mute">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </Page>
  )
}
