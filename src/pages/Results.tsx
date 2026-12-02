import { useMemo, useState } from 'react'
import { ChevronRight, ExternalLink, Search } from 'lucide-react'
import clsx from 'clsx'
import { EscrowChip, MakerLink, Prize } from '@/components/bits'
import { Page } from '@/components/Layout'
import { EmptyState, Skeleton, inputCls } from '@/components/ui'
import { useAppData } from '@/hooks/appDataContext'
import { usePayouts } from '@/hooks/data'
import { txUrl } from '@/lib/escrow'
import { fmtDate, ordinal, usd } from '@/lib/format'
import { Link, paths } from '@/lib/router'
import { CATEGORIES, type Bounty } from '@/lib/types'

/** One completed bounty: summary row, expandable payout record with a transaction link per payout. */
function ResultRow({ bounty, defaultOpen }: { bounty: Bounty; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  const { payouts } = usePayouts(bounty)
  return (
    <article className="border-b border-edge last:border-b-0">
      <div className="row-hover grid grid-cols-[1fr_auto_auto] items-center gap-x-4 gap-y-1 px-4 py-3 sm:grid-cols-[1fr_5rem_6rem_auto]">
        <div className="min-w-0">
          <Link to={paths.bounty(bounty.id)} className="block truncate text-[15px] font-medium hover:text-lime">{bounty.title}</Link>
          <p className="tnum mt-0.5 text-xs text-mute">{bounty.category} · {bounty.places} {bounty.places === 1 ? 'place' : 'places'} · {bounty.entryCount} entries</p>
          <EscrowChip bounty={bounty} />
        </div>
        <span className="tnum hidden text-xs text-mute sm:block">{fmtDate(bounty.deadline).split(',')[0]}</span>
        <Prize amount={bounty.prize} size="md" className="text-right" />
        <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={open ? 'Hide payouts' : 'Show payouts'} className="btn flex h-10 w-10 items-center justify-center text-mute hover:text-white">
          <ChevronRight size={16} className={clsx('transition-transform duration-150', open && 'rotate-90')} />
        </button>
      </div>
      {open ? (
        <div className="border-t border-edge bg-black/20 px-4 py-3">
          {payouts.length === 0 ? (
            <p className="text-sm text-mute">No payouts. The pool went back to the host.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-mute">
                  <th className="w-14 py-1.5 font-normal">Place</th>
                  <th className="py-1.5 font-normal">Maker</th>
                  <th className="py-1.5 text-right font-normal">Amount</th>
                  <th className="w-24 py-1.5 pl-4 text-right font-normal">Transaction</th>
                </tr>
              </thead>
              <tbody>
                {payouts.map((p) => (
                  <tr key={p.rank} className="border-t border-edge/60">
                    <td className="py-2 text-mute">{ordinal(p.rank)}</td>
                    <td className="max-w-0 py-2"><MakerLink id={p.maker} label={p.makerLabel} size={20} /></td>
                    <td className="fig tnum py-2 text-right text-base">{usd(p.amount, { cents: !Number.isInteger(p.amount) })}</td>
                    <td className="py-2 pl-4 text-right">
                      {p.txHash ? (
                        <a href={txUrl(p.txHash)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[13px] text-lime hover:underline">
                          View <ExternalLink size={11} />
                        </a>
                      ) : (
                        <span className="text-mute" title="No onchain transaction for this payout">–</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-edge">
                  <td className="py-2 text-mute" colSpan={2}>Total paid</td>
                  <td className="fig tnum py-2 text-right text-base">{usd(payouts.reduce((s, p) => s + p.amount, 0), { cents: true })}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      ) : null}
    </article>
  )
}

export default function Results() {
  const { finalized, wins, isLoading, stats, bounties } = useAppData()
  const [cat, setCat] = useState('All')
  const [q, setQ] = useState('')

  const list = useMemo(() => {
    const term = q.trim().toLowerCase()
    return finalized.filter((b) => (cat === 'All' || b.category === cat) && (!term || `${b.title} ${b.hostLabel}`.toLowerCase().includes(term)))
  }, [finalized, cat, q])

  const top = useMemo(() => {
    // Platform-level ranking: only payouts that came out of the escrow contract count.
    const onchain = new Set(bounties.filter((b) => b.source === 'chain').map((b) => b.id))
    const m = new Map<string, { id: string; label: string; total: number; wins: number }>()
    for (const w of wins) {
      if (!onchain.has(w.bountyId)) continue
      const k = w.maker.toLowerCase()
      const cur = m.get(k) ?? { id: w.maker, label: w.makerLabel, total: 0, wins: 0 }
      cur.total += w.amount
      cur.wins += 1
      m.set(k, cur)
    }
    return [...m.values()].sort((a, b) => b.total - a.total).slice(0, 5)
  }, [wins, bounties])

  return (
    <Page className="space-y-6">
      <h1 className="t-page">Results</h1>

      {stats.completed > 0 ? (
        <p className="tnum text-sm text-mute">
          Onchain: {stats.completed} completed, {usd(stats.paidOut, { cents: true })} paid to {stats.makersPaid} {stats.makersPaid === 1 ? 'maker' : 'makers'}.
        </p>
      ) : null}

      {top.length > 0 ? (
        <section>
          <h2 className="t-section mb-2">Top onchain earners</h2>
          <ol className="divide-y divide-edge rounded-xl border border-edge bg-panel">
            {top.map((t, i) => (
              <li key={t.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                <span className="fig w-5 text-mute">{i + 1}</span>
                <span className="min-w-0 flex-1"><MakerLink id={t.id} label={t.label} size={22} /></span>
                <span className="tnum text-xs text-mute">{t.wins} {t.wins === 1 ? 'win' : 'wins'}</span>
                <span className="fig tnum text-base">{usd(t.total)}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <div className="grid gap-2 sm:grid-cols-[1fr_12rem]">
        <div className="relative">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search completed bounties" aria-label="Search results" className={clsx(inputCls, 'pl-9')} />
        </div>
        <select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)} className={inputCls}>
          {['All', ...CATEGORIES].map((c) => <option key={c} value={c}>{c === 'All' ? 'All categories' : c}</option>)}
        </select>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : list.length === 0 ? (
        <EmptyState title="No completed bounty matches." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-edge bg-panel">
          {list.map((b, i) => <ResultRow key={b.id} bounty={b} defaultOpen={i === 0} />)}
        </div>
      )}
    </Page>
  )
}
