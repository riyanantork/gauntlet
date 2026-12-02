import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { BadgeCheck, ChevronDown, ExternalLink, Search, Trophy } from 'lucide-react'
import clsx from 'clsx'
import { EscrowChip, Prize } from '@/components/bits'
import { Page } from '@/components/Layout'
import { Avatar, EmptyState, Skeleton, inputCls } from '@/components/ui'
import { useAppData } from '@/hooks/appDataContext'
import { usePayouts } from '@/hooks/data'
import { colorway } from '@/lib/categories'
import { txUrl } from '@/lib/escrow'
import { fmtDate, ordinal, usd } from '@/lib/format'
import { Link, paths } from '@/lib/router'
import { CATEGORIES, type Bounty, type Category } from '@/lib/types'

function ResultCard({ bounty, index }: { bounty: Bounty; index: number }) {
  const [open, setOpen] = useState(index === 0)
  const { payouts } = usePayouts(bounty)
  const cw = colorway(bounty.category)
  const Icon = cw.icon
  const tx = payouts.find((p) => p.txHash)?.txHash
  return (
    <motion.article initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ type: 'spring', stiffness: 260, damping: 26 }} className="overflow-hidden rounded-3xl border border-white/10 bg-panel">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl" style={{ background: `linear-gradient(135deg, ${cw.from}, ${cw.to})`, color: cw.ink }}>
          <Icon size={26} />
        </span>
        <div className="min-w-0 flex-1">
          <Link to={paths.bounty(bounty.id)} className="font-display text-xl font-bold leading-tight hover:text-lime">{bounty.title}</Link>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-mute">
            <span>{bounty.category}</span>
            <span>Closed {fmtDate(bounty.deadline)}</span>
            <span>{bounty.entryCount} entries</span>
            {bounty.source === 'chain' ? <span className="inline-flex items-center gap-1 font-bold text-lime"><BadgeCheck size={13} /> Verified onchain</span> : null}
            <EscrowChip bounty={bounty} />
          </div>
        </div>
        <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:justify-start sm:gap-1">
          <Prize amount={bounty.prize} size="md" className="text-lime" />
          <div className="flex -space-x-2">
            {payouts.slice(0, 3).map((p) => (
              <span key={p.rank} className="rounded-full ring-2 ring-panel"><Avatar seed={p.maker} label={p.makerLabel} size={28} /></span>
            ))}
          </div>
        </div>
        <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={open ? 'Hide final leaderboard' : 'Show final leaderboard'} className="flex h-11 w-11 shrink-0 items-center justify-center self-end rounded-full bg-white/5 hover:bg-white/10 sm:self-center">
          <ChevronDown size={18} className={clsx('transition', open && 'rotate-180')} />
        </button>
      </div>
      {open ? (
        <div className="border-t border-white/10 bg-white/[0.02] p-5">
          <div className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-mute">Final leaderboard and payouts</div>
          {payouts.length === 0 ? (
            <p className="text-sm text-mute">No payouts were made. The pool went back to the host.</p>
          ) : (
            <ol className="space-y-2">
              {payouts.map((p) => (
                <li key={p.rank} className="flex items-center gap-3 rounded-2xl bg-white/5 px-3 py-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sun font-display text-sm font-bold text-ink">{p.rank}</span>
                  <Link to={paths.profile(p.maker)} className="min-w-0 flex-1 truncate font-bold hover:text-lime">{p.makerLabel}</Link>
                  <span className="hidden text-xs text-mute sm:block">{ordinal(p.rank)} place</span>
                  <b className="score-num text-lime">{usd(p.amount)}</b>
                </li>
              ))}
            </ol>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
            <Link to={paths.bounty(bounty.id)} className="font-bold text-lime hover:underline">Open full bounty</Link>
            {tx ? (
              <a href={txUrl(tx)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold hover:text-lime">Payout transaction <ExternalLink size={13} /></a>
            ) : null}
          </div>
        </div>
      ) : null}
    </motion.article>
  )
}

export default function Results() {
  const { finalized, wins, isLoading, stats, bounties } = useAppData()
  const [cat, setCat] = useState<Category | 'All'>('All')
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
    <Page className="space-y-8">
      <div>
        <h1 className="font-display text-4xl font-bold uppercase sm:text-6xl">Results archive</h1>
        <p className="mt-2 max-w-xl text-mute">Every completed bounty with its final ranking and the exact amount paid to each place. Bounties funded through the contract link to the payout transaction.</p>
      </div>

      {stats.completed > 0 ? (
        <p className="rounded-2xl border border-lime/30 bg-lime/[0.07] px-4 py-3 text-sm text-white/85">
          <b className="text-lime">Read from the escrow contract:</b> {stats.completed} completed {stats.completed === 1 ? 'bounty' : 'bounties'}, {usd(stats.paidOut, { cents: true })} paid to {stats.makersPaid} {stats.makersPaid === 1 ? 'maker' : 'makers'}.
        </p>
      ) : null}

      {top.length > 0 ? (
        <section>
          <h2 className="mb-1 flex items-center gap-2 font-display text-2xl font-bold"><Trophy size={22} className="text-sun" /> Top onchain earners</h2>
          <p className="mb-3 text-sm text-mute">Ranked by USDC paid out by the escrow contract.</p>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
            {top.map((t, i) => (
              <Link key={t.id} to={paths.profile(t.id)} className="flex min-w-[220px] items-center gap-3 rounded-3xl border border-white/10 bg-white/[0.04] p-4 hover:border-lime/40">
                <span className="score-num text-3xl text-white/25">{i + 1}</span>
                <Avatar seed={t.id} label={t.label} size={40} />
                <div className="min-w-0">
                  <div className="truncate font-bold">{t.label}</div>
                  <div className="score-num text-lime">{usd(t.total)}</div>
                  <div className="text-xs text-mute">{t.wins} {t.wins === 1 ? 'win' : 'wins'}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <div className="space-y-3">
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-mute" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search finished bounties" aria-label="Search results" className={clsx(inputCls, 'pl-11')} />
        </div>
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {(['All', ...CATEGORIES] as const).map((c) => (
            <button key={c} onClick={() => setCat(c)} aria-pressed={cat === c} className={clsx('relative min-h-[44px] shrink-0 rounded-full px-4 text-sm font-bold transition-colors', cat === c ? 'text-ink' : 'bg-white/5 text-white/80 hover:bg-white/10')}>
              {cat === c ? <motion.span layoutId="results-cat" className="absolute inset-0 rounded-full bg-lime" transition={{ type: 'spring', stiffness: 420, damping: 32 }} /> : null}
              <span className="relative">{c}</span>
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28" />)}</div>
      ) : list.length === 0 ? (
        <EmptyState icon={Trophy} title="No completed bounty in this view" body="Clear the search or pick another category to see finished results." />
      ) : (
        <div className="space-y-3">{list.map((b, i) => <ResultCard key={b.id} bounty={b} index={i} />)}</div>
      )}
    </Page>
  )
}
