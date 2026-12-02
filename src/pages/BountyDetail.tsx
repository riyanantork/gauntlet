import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Clock, ExternalLink, FileSearch, Gavel, Link2, Lock, PartyPopper, PenLine, Scale, Send, ShieldAlert, Trophy, Users } from 'lucide-react'
import { toast } from 'sonner'
import { Confetti } from '@/components/Confetti'
import { PosterArt } from '@/components/BountyCard'
import { Countdown, EscrowBadge, LifecycleStepper, MakerLink, PayoutTable, PhasePill, Prize } from '@/components/bits'
import { EntryCard, entryState } from '@/components/EntryCard'
import { HostPanel } from '@/components/HostPanel'
import { Leaderboard } from '@/components/Leaderboard'
import { Page } from '@/components/Layout'
import { Button, EmptyState, Skeleton } from '@/components/ui'
import { useBounty, useEntries, useNow, usePayouts } from '@/hooks/data'
import { useEscrow } from '@/hooks/useEscrow'
import { useWallet } from '@/hooks/walletContext'
import { colorway } from '@/lib/categories'
import { JUDGING_GRACE_MS, txUrl } from '@/lib/escrow'
import { fmtDate, ordinal, usd } from '@/lib/format'
import { acceptsEntries, phaseOf } from '@/lib/lifecycle'
import { Link, navigate, paths } from '@/lib/router'
import { buildShareLink } from '@/lib/share'
import { runTx } from '@/lib/tx'

function DetailSkeleton() {
  return (
    <Page className="space-y-5">
      <Skeleton className="h-6 w-32" />
      <Skeleton className="h-80 w-full !rounded-[32px]" />
      <Skeleton className="h-20 w-full" />
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <Skeleton className="h-96" />
        <Skeleton className="h-96" />
      </div>
    </Page>
  )
}

export default function BountyDetail({ id }: { id: string }) {
  const { bounty, isLoading, notFound } = useBounty(id)
  const { entries, isLoading: entriesLoading } = useEntries(bounty)
  const { payouts } = usePayouts(bounty)
  const { address, ensureConnected } = useWallet()
  const escrow = useEscrow()
  const now = useNow()
  const [shareUrl, setShareUrl] = useState<string>()
  const [settling, setSettling] = useState(false)
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    let live = true
    void buildShareLink(paths.bounty(id)).then((u) => live && setShareUrl(u))
    return () => {
      live = false
    }
  }, [id])

  const phase = bounty ? phaseOf(bounty, now) : 'open'
  const me = address?.toLowerCase()
  const myPayout = payouts.find((p) => p.maker.toLowerCase() === me)
  const celebrateKey = bounty ? `gauntlet.celebrated.${bounty.id}` : ''
  const [seenBefore] = useState(() => !!celebrateKey && sessionStorage.getItem(celebrateKey) !== null)
  const celebrate = phase === 'completed' && (!seenBefore || !!myPayout)
  useEffect(() => {
    if (celebrate && celebrateKey) sessionStorage.setItem(celebrateKey, '1')
  }, [celebrate, celebrateKey])

  const active = useMemo(() => entries.filter((e) => !e.disqualified), [entries])
  const removed = useMemo(() => entries.filter((e) => e.disqualified), [entries])
  const sorted = useMemo(() => [...active].sort((a, b) => b.submittedAt - a.submittedAt), [active])

  if (isLoading) return <DetailSkeleton />
  if (notFound || !bounty)
    return (
      <Page>
        <EmptyState icon={FileSearch} title="We could not find that bounty" body="The link may be old or mistyped. Browse the live list to find something to win." action={<Button onClick={() => navigate(paths.browse)}>Browse bounties</Button>} />
      </Page>
    )

  const cw = colorway(bounty.category)
  const Icon = cw.icon
  const isHost = !!me && bounty.host.toLowerCase() === me
  const myEntry = entries.find((e) => e.maker.toLowerCase() === me)
  const open = acceptsEntries(phase)
  const completed = phase === 'completed'
  const entryCount = entriesLoading || entries.length === 0 ? bounty.entryCount : active.length
  const canSettle = bounty.source === 'chain' && phase === 'judging' && now >= bounty.deadline + JUDGING_GRACE_MS
  const wonIds = new Set(payouts.map((p) => p.entryId))
  const shownEntries = showAll ? sorted : sorted.slice(0, 8)
  const txHash = payouts.find((p) => p.txHash)?.txHash
  const stateOf = (e: (typeof entries)[number]) => entryState(e, { finalized: completed, won: wonIds.has(e.id), judging: phase === 'judging' })

  const submit = () => {
    if (!ensureConnected('Connect a wallet to enter this bounty.')) return
    navigate(paths.submit(bounty.id))
  }
  const settle = async () => {
    if (!ensureConnected('Connect a wallet to settle this bounty.')) return
    setSettling(true)
    await runTx({ pending: 'Settling from the current scores…', success: 'Settled. Winners were paid by the contract.' }, () => escrow.settleExpired(bounty.id))
    setSettling(false)
  }
  const copy = async () => {
    if (!shareUrl) return
    await navigator.clipboard.writeText(shareUrl)
    toast.success('Link copied')
  }

  return (
    <Page className="space-y-6">
      <Confetti run={celebrate} />
      <Link to={paths.browse} className="inline-flex min-h-[44px] items-center gap-2 text-sm font-bold text-mute hover:text-white">
        <ArrowLeft size={16} /> All bounties
      </Link>

      {myPayout ? (
        <motion.div
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 220, damping: 14 }}
          className="flex items-center gap-4 rounded-3xl bg-gradient-to-r from-lime to-cyan p-5 text-ink"
        >
          <PartyPopper size={36} className="shrink-0" />
          <div className="min-w-0">
            <div className="font-display text-2xl font-bold leading-tight">You won {usd(myPayout.amount)}!</div>
            <p className="text-sm font-medium opacity-80">You finished {ordinal(myPayout.rank)}. Paid straight to your wallet.</p>
          </div>
        </motion.div>
      ) : null}

      <section className="relative overflow-hidden rounded-[32px] p-5 sm:p-10" style={{ background: `linear-gradient(135deg, ${cw.from}, ${cw.to})`, color: cw.ink }}>
        <PosterArt category={bounty.category} seed={bounty.id} />
        <Icon size={280} strokeWidth={1} className="absolute -right-10 -top-10 rotate-12 opacity-[0.13]" />
        <div className="relative grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-end">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider text-ink" style={{ background: cw.chip }}>
                <Icon size={13} strokeWidth={2.6} /> {bounty.category}
              </span>
              <PhasePill phase={phase} />
            </div>
            <h1 className="mt-4 break-words font-display text-3xl font-bold uppercase leading-[1] sm:text-6xl">{bounty.title}</h1>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium">
              <span className="inline-flex min-w-0 items-center gap-2">
                Hosted by {bounty.source === 'chain' ? <MakerLink id={bounty.host} label={bounty.hostLabel} size={24} /> : <b>{bounty.hostLabel}</b>}
              </span>
              <button onClick={() => void copy()} disabled={!shareUrl} className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-black/25 px-3 font-bold hover:bg-black/35 disabled:opacity-50">
                <Link2 size={14} /> Copy link
              </button>
            </div>
          </div>
          <div className="lg:text-right">
            <div className="text-xs font-bold uppercase tracking-[0.2em] opacity-80">Prize pool · USDC</div>
            <Prize amount={bounty.prize} size="xl" count className="drop-shadow-[0_4px_0_rgba(0,0,0,0.25)]" />
            <div className="mt-3 text-sm font-bold opacity-90">
              {bounty.places} paid {bounty.places === 1 ? 'place' : 'places'} · {entryCount} {entryCount === 1 ? 'entry' : 'entries'}
            </div>
          </div>
        </div>
        <div className="relative mt-8 rounded-3xl bg-black/25 p-4 backdrop-blur">
          {open ? (
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Clock size={16} /> {phase === 'closing' ? 'Closing soon. ' : ''}Entries close {fmtDate(bounty.deadline)}
              </div>
              <Countdown deadline={bounty.deadline} variant="boxes" className="w-full lg:w-[26rem]" />
            </div>
          ) : (
            <div className="flex items-start gap-2 text-sm font-bold">
              {phase === 'judging' ? <Lock size={16} className="mt-0.5 shrink-0" /> : <Clock size={16} className="mt-0.5 shrink-0" />}
              <span>
                {phase === 'judging'
                  ? `Entries locked since ${fmtDate(bounty.deadline)}. The host is judging.`
                  : phase === 'completed'
                    ? `Closed ${fmtDate(bounty.deadline)}. Final results and payouts are below.`
                    : `Closed ${fmtDate(bounty.deadline)}.`}
              </span>
            </div>
          )}
        </div>
      </section>

      <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
        <LifecycleStepper bounty={bounty} />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-8">
          <section>
            <h2 className="mb-3 font-display text-2xl font-bold">The brief</h2>
            <div className="space-y-3 rounded-3xl border border-white/10 bg-white/[0.03] p-5 text-[15px] leading-relaxed text-white/85">
              {bounty.brief.split(/\n+/).map((p, i) => (
                <p key={i} className="break-words">{p}</p>
              ))}
              {bounty.tags.length > 0 ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {bounty.tags.map((t) => (
                    <span key={t} className="rounded-full bg-white/5 px-3 py-1 text-xs font-bold text-mute">#{t}</span>
                  ))}
                </div>
              ) : null}
            </div>
          </section>

          <section>
            <h2 className="mb-3 flex items-center gap-2 font-display text-2xl font-bold"><Scale size={22} className="text-sun" /> How it is judged</h2>
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
              <p className="text-sm text-mute">Method</p>
              <p className="font-bold">{bounty.judgingMethod}</p>
              {bounty.criteria.length > 0 ? (
                <ul className="mt-4 space-y-2">
                  {bounty.criteria.map((c, i) => (
                    <li key={i} className="flex gap-3 text-[15px] text-white/85">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sun/20 text-xs font-bold text-sun">{i + 1}</span>
                      <span className="min-w-0 break-words">{c}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              <p className="mt-4 text-xs text-mute">Scores run from 0 to 100. Ties go to the earlier entry.</p>
            </div>
          </section>

          {completed && payouts.length > 0 ? (
            <section>
              <h2 className="mb-3 flex items-center gap-2 font-display text-2xl font-bold"><Trophy size={22} className="text-sun" /> Winners</h2>
              <div className="grid gap-3 sm:grid-cols-3">
                {payouts.slice(0, 3).map((p, i) => (
                  <motion.div
                    key={p.rank}
                    initial={{ opacity: 0, y: 24, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 16, delay: 0.1 + i * 0.1 }}
                    className="rounded-3xl border border-white/10 p-4 text-center"
                    style={{ background: ['linear-gradient(160deg,#FFD23F44,#FF8A1F11)', 'linear-gradient(160deg,#D5D9E433,#7C5CFF11)', 'linear-gradient(160deg,#E39A5A33,#FF4D8D11)'][i] }}
                  >
                    <div className="font-display text-sm font-bold uppercase tracking-widest text-mute">{ordinal(i + 1)}</div>
                    <div className="my-3 flex justify-center"><MakerLink id={p.maker} label={p.makerLabel} /></div>
                    <Prize amount={p.amount} size="md" className="text-lime" />
                  </motion.div>
                ))}
              </div>
            </section>
          ) : null}

          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold">{completed ? 'Final leaderboard' : 'Leaderboard'}</h2>
              {bounty.source === 'chain' && !completed ? (
                <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-lime">
                  <span className="h-2 w-2 animate-pulseDot rounded-full bg-lime" /> Live
                </span>
              ) : null}
            </div>
            <Leaderboard bounty={bounty} entries={active} payouts={payouts} me={address} finalized={completed} />
          </section>

          {completed && payouts.length > 0 ? (
            <section>
              <h2 className="mb-3 font-display text-2xl font-bold">Payout record</h2>
              <div className="overflow-hidden rounded-3xl border border-white/10">
                {payouts.map((p, i) => (
                  <div key={p.rank} className={`flex items-center gap-3 px-4 py-3 ${i > 0 ? 'border-t border-white/10' : ''}`}>
                    <span className="w-7 text-center font-display font-bold text-mute">{p.rank}</span>
                    <div className="min-w-0 flex-1"><MakerLink id={p.maker} label={p.makerLabel} size={26} /></div>
                    <b className="score-num text-lime">{usd(p.amount)}</b>
                  </div>
                ))}
                <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-white/[0.04] px-4 py-3 text-sm">
                  <b>Total paid</b>
                  <b className="score-num">{usd(payouts.reduce((s, p) => s + p.amount, 0), { cents: true })}</b>
                </div>
              </div>
              {txHash ? (
                <a href={txUrl(txHash)} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-lime hover:underline">
                  Verify the payout on the explorer <ExternalLink size={13} />
                </a>
              ) : null}
            </section>
          ) : null}

          {isHost && bounty.source === 'chain' ? (
            <HostPanel bounty={bounty} entries={entries} deadlinePassed={phase !== 'open' && phase !== 'closing'} settled={phase === 'completed' || phase === 'refunded' || phase === 'cancelled'} />
          ) : null}

          <section>
            <h2 className="mb-3 flex items-center gap-2 font-display text-2xl font-bold">
              <Users size={22} className="text-cyan" /> Entries <span className="text-mute">({entryCount})</span>
            </h2>
            {phase === 'judging' ? (
              <p className="mb-3 flex items-center gap-2 rounded-2xl bg-sun/10 p-3 text-sm text-sun"><Lock size={15} className="shrink-0" /> Entries are locked while the host judges.</p>
            ) : null}
            {sorted.length === 0 ? (
              <EmptyState
                icon={Send}
                title="No entries yet"
                body={open ? 'Nobody has entered so far, which means the field is wide open. Send in your work and take the lead.' : 'This bounty closed without any entries.'}
                action={open && !isHost ? <Button icon={Send} onClick={submit}>Submit entry</Button> : undefined}
              />
            ) : (
              <div className="space-y-2.5">
                {shownEntries.map((e) => (
                  <EntryCard key={`${e.id}-${e.maker}`} entry={e} mine={!!me && e.maker.toLowerCase() === me} state={stateOf(e)} />
                ))}
                {sorted.length > 8 ? (
                  <button onClick={() => setShowAll((s) => !s)} className="min-h-[44px] w-full rounded-2xl bg-white/5 text-sm font-bold hover:bg-white/10">
                    {showAll ? 'Show fewer' : `Show all ${sorted.length} entries`}
                  </button>
                ) : null}
              </div>
            )}
            {removed.length > 0 ? (
              <details className="mt-4 rounded-2xl border border-white/10 bg-white/[0.02] p-3">
                <summary className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm font-bold text-pink"><ShieldAlert size={15} /> Removed by the host ({removed.length})</summary>
                <div className="mt-2 space-y-2">
                  {removed.map((e) => (
                    <EntryCard key={`${e.id}-${e.maker}`} entry={e} mine={!!me && e.maker.toLowerCase() === me} state="removed" />
                  ))}
                </div>
              </details>
            ) : null}
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-3xl border border-white/10 bg-panel p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold">Payouts</h2>
              <span className="text-xs font-bold uppercase tracking-widest text-mute">{usd(bounty.prize)} pool</span>
            </div>
            <PayoutTable bounty={bounty} paid={completed ? payouts : undefined} />
            <p className="mt-3 text-xs text-mute">
              {bounty.fee > 0 ? `A platform fee of ${usd(bounty.fee, { cents: true })} was paid on top by the host.` : 'No platform fee is taken from this pool.'}
            </p>
          </div>

          <EscrowBadge bounty={bounty} large />

          <div className="rounded-3xl border border-white/10 bg-panel p-5">
            {open ? (
              isHost ? (
                <p className="text-sm text-white/80">You are hosting this bounty, so you cannot enter it. Score entries from the host controls below the leaderboard.</p>
              ) : myEntry && !myEntry.disqualified ? (
                <div className="space-y-3">
                  <div className="text-sm text-mute">Your entry</div>
                  <EntryCard entry={myEntry} mine state={stateOf(myEntry)} />
                  <Button variant="outline" icon={PenLine} className="w-full" onClick={() => navigate(paths.submit(bounty.id))}>Edit my entry</Button>
                  <p className="text-xs text-mute">You can edit until the deadline. Editing resets your score.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <Button size="lg" icon={Send} className="w-full" onClick={submit}>Submit Entry</Button>
                  <p className="text-center text-xs text-mute">Links, files and a short note for the judges. Free to enter.</p>
                </div>
              )
            ) : (
              <div className="space-y-3 text-sm text-white/80">
                {myEntry ? (
                  <>
                    <div className="text-mute">Your entry</div>
                    <EntryCard entry={myEntry} mine state={stateOf(myEntry)} />
                  </>
                ) : null}
                <p className="flex items-start gap-2">
                  <Gavel size={16} className="mt-0.5 shrink-0 text-sun" />
                  {completed
                    ? 'This bounty is complete and the pool has been paid out.'
                    : phase === 'judging'
                      ? 'Entries are locked and the host is judging. If results are not published within 14 days, anyone can settle from the posted scores.'
                      : 'This bounty is closed.'}
                </p>
                {canSettle ? <Button icon={Gavel} className="w-full" loading={settling} onClick={() => void settle()}>Settle now</Button> : null}
              </div>
            )}
          </div>

          {completed ? (
            <Link to={paths.results} className="block rounded-2xl bg-white/5 p-4 text-center text-sm font-bold hover:bg-white/10">See it in the results archive</Link>
          ) : null}
        </aside>
      </div>
    </Page>
  )
}
