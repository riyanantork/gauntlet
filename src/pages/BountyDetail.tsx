import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Link2 } from 'lucide-react'
import { toast } from 'sonner'
import { Countdown, EscrowBadge, LifecycleStepper, MakerLink, PayoutTable, PhasePill, Prize } from '@/components/bits'
import { EntriesTable } from '@/components/EntriesTable'
import { StateChip, entryState } from '@/components/EntryCard'
import { HostPanel } from '@/components/HostPanel'
import { Page } from '@/components/Layout'
import { Button, EmptyState, Skeleton } from '@/components/ui'
import { useBounty, useEntries, useNow, usePayouts } from '@/hooks/data'
import { useEscrow } from '@/hooks/useEscrow'
import { useWallet } from '@/hooks/walletContext'
import { colorway } from '@/lib/categories'
import { JUDGING_GRACE_MS } from '@/lib/escrow'
import { fmtDate, ordinal, scoreText, usd } from '@/lib/format'
import { acceptsEntries, phaseOf } from '@/lib/lifecycle'
import { Link, navigate, paths } from '@/lib/router'
import { buildShareLink } from '@/lib/share'
import { runTx } from '@/lib/tx'

function DetailSkeleton() {
  return (
    <Page className="space-y-5">
      <Skeleton className="h-5 w-24" />
      <Skeleton className="h-9 w-2/3" />
      <Skeleton className="h-28 w-full" />
      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <Skeleton className="h-96" />
        <Skeleton className="h-72" />
      </div>
    </Page>
  )
}

function Figure({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <div className="t-label">{label}</div>
      <div className="mt-1">{children}</div>
    </div>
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

  useEffect(() => {
    let live = true
    void buildShareLink(paths.bounty(id)).then((u) => live && setShareUrl(u))
    return () => {
      live = false
    }
  }, [id])

  const me = address?.toLowerCase()
  const active = useMemo(() => entries.filter((e) => !e.disqualified), [entries])

  if (isLoading) return <DetailSkeleton />
  if (notFound || !bounty)
    return (
      <Page>
        <EmptyState title="Bounty not found." action={<Button onClick={() => navigate(paths.browse)}>Browse bounties</Button>} />
      </Page>
    )

  const phase = phaseOf(bounty, now)
  const Icon = colorway(bounty.category).icon
  const myPayout = payouts.find((p) => p.maker.toLowerCase() === me)
  const isHost = !!me && bounty.host.toLowerCase() === me
  const myEntry = entries.find((e) => e.maker.toLowerCase() === me)
  const open = acceptsEntries(phase)
  const completed = phase === 'completed'
  const entryCount = entriesLoading || entries.length === 0 ? bounty.entryCount : active.length
  const canSettle = bounty.source === 'chain' && phase === 'judging' && now >= bounty.deadline + JUDGING_GRACE_MS
  const wonIds = new Set(payouts.map((p) => p.entryId))
  const myState = myEntry ? entryState(myEntry, { finalized: completed, won: wonIds.has(myEntry.id), judging: phase === 'judging' }) : null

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
    <Page className="space-y-8">
      <div>
        <Link to={paths.browse} className="inline-flex min-h-[44px] items-center gap-1.5 text-[13px] text-mute hover:text-white sm:min-h-0">
          <ArrowLeft size={14} /> Bounties
        </Link>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-mute">
          <span className="inline-flex items-center gap-1.5"><Icon size={13} /> {bounty.category}</span>
          <PhasePill phase={phase} />
          <span className="inline-flex items-center gap-1.5">
            Hosted by {bounty.source === 'chain' ? <MakerLink id={bounty.host} label={bounty.hostLabel} size={18} /> : <span className="text-white/80">{bounty.hostLabel}</span>}
          </span>
          <button onClick={() => void copy()} disabled={!shareUrl} className="btn inline-flex min-h-[32px] items-center gap-1 hover:text-white disabled:opacity-50">
            <Link2 size={13} /> Copy link
          </button>
        </div>
        <h1 className="t-page mt-2 max-w-3xl break-words sm:text-[30px]">{bounty.title}</h1>

        {myPayout ? (
          <div className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-lime/40 bg-lime/[0.07] px-4 py-3">
            <span className="text-sm">You finished {ordinal(myPayout.rank)} and were paid.</span>
            <span className="fig text-xl text-lime">{usd(myPayout.amount)}</span>
          </div>
        ) : null}

        <div className="mt-5 grid divide-y divide-edge overflow-hidden rounded-xl border border-edge bg-panel sm:grid-cols-[1.2fr_1.6fr_auto_auto] sm:divide-x sm:divide-y-0">
          <Figure label="Prize pool" className="px-4 py-4">
            <Prize amount={bounty.prize} size="xl" />
          </Figure>
          <Figure label={open ? `Closes ${fmtDate(bounty.deadline)}` : phase === 'judging' ? 'Entries locked' : `Closed ${fmtDate(bounty.deadline)}`} className="px-4 py-4">
            {open ? <Countdown deadline={bounty.deadline} variant="block" /> : <span className="fig text-2xl text-white/80">{phase === 'judging' ? 'Judging' : phase === 'completed' ? 'Completed' : 'Closed'}</span>}
          </Figure>
          <Figure label="Places" className="px-4 py-4 sm:min-w-[6rem]">
            <span className="fig text-2xl">{bounty.places}</span>
          </Figure>
          <Figure label="Entries" className="px-4 py-4 sm:min-w-[6rem]">
            <span className="fig text-2xl">{entryCount}</span>
          </Figure>
        </div>

        <div className="mt-4 overflow-x-auto"><div className="min-w-[30rem]"><LifecycleStepper bounty={bounty} /></div></div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-8">
          <section>
            <h2 className="t-section mb-3">Brief</h2>
            <div className="max-w-[68ch] space-y-3 text-[15px] leading-relaxed text-white/85">
              {bounty.brief.split(/\n+/).map((p, i) => (
                <p key={i} className="break-words">{p}</p>
              ))}
            </div>
            {bounty.tags.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {bounty.tags.map((t) => <span key={t} className="rounded-md border border-edge px-1.5 py-0.5 text-xs text-mute">{t}</span>)}
              </div>
            ) : null}
          </section>

          <section>
            <h2 className="t-section mb-3">Judging</h2>
            <p className="text-sm text-white/85">{bounty.judgingMethod}</p>
            {bounty.criteria.length > 0 ? (
              <ul className="mt-3 divide-y divide-edge/60 rounded-xl border border-edge bg-panel">
                {bounty.criteria.map((c, i) => (
                  <li key={i} className="flex gap-3 px-4 py-2.5 text-sm">
                    <span className="tnum w-4 shrink-0 text-mute">{i + 1}</span>
                    <span className="min-w-0 break-words">{c}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="mt-2 text-xs text-mute">Scored 0 to 100. Ties go to the earlier entry.</p>
          </section>

          {isHost && bounty.source === 'chain' ? (
            <HostPanel bounty={bounty} entries={entries} deadlinePassed={phase !== 'open' && phase !== 'closing'} settled={completed || phase === 'refunded' || phase === 'cancelled'} />
          ) : null}

          <section>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="t-section">{completed ? 'Final leaderboard' : 'Leaderboard'} <span className="tnum font-normal text-mute">· {entryCount}</span></h2>
              {bounty.source === 'chain' && !completed ? (
                <span className="inline-flex items-center gap-1.5 text-xs text-mute"><span className="h-1.5 w-1.5 animate-pulseDot rounded-full bg-lime" /> Live</span>
              ) : null}
            </div>
            {entries.length === 0 ? (
              <EmptyState title={open ? 'No entries yet.' : 'This bounty closed without entries.'} action={open && !isHost ? <Button onClick={submit}>Submit entry</Button> : undefined} />
            ) : (
              <EntriesTable bounty={bounty} entries={entries} payouts={payouts} me={address} finalized={completed} judging={phase === 'judging'} />
            )}
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <section className="rounded-xl border border-edge bg-panel p-4">
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <h2 className="t-section">Payouts</h2>
              <span className="tnum text-xs text-mute">{usd(bounty.prize)} pool</span>
            </div>
            <PayoutTable bounty={bounty} paid={completed ? payouts : undefined} />
            {bounty.fee > 0 ? <p className="mt-2 text-xs text-mute">Fee {usd(bounty.fee, { cents: true })}, paid by the host on top.</p> : null}
          </section>

          <EscrowBadge bounty={bounty} />

          <section className="rounded-xl border border-edge bg-panel p-4">
            {open ? (
              isHost ? (
                <p className="text-sm text-mute">You host this bounty.</p>
              ) : myEntry && !myEntry.disqualified ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Your entry</span>
                    {myState ? <StateChip state={myState} /> : null}
                  </div>
                  <div className="flex items-baseline justify-between text-sm text-mute">
                    <span>Score</span>
                    <span className="fig text-base text-white">{scoreText(myEntry.score)}</span>
                  </div>
                  <Button variant="outline" className="w-full" onClick={() => navigate(paths.submit(bounty.id))}>Edit entry</Button>
                </div>
              ) : (
                <Button size="lg" className="w-full" onClick={submit}>Submit entry</Button>
              )
            ) : (
              <div className="space-y-3 text-sm">
                {myEntry && myState ? (
                  <div className="flex items-center justify-between">
                    <span>Your entry</span>
                    <StateChip state={myState} />
                  </div>
                ) : null}
                <p className="text-mute">{completed ? 'Results are final.' : phase === 'judging' ? 'Entries are locked.' : 'Closed.'}</p>
                {canSettle ? <Button className="w-full" loading={settling} onClick={() => void settle()}>Settle now</Button> : null}
                {completed ? <Link to={paths.results} className="inline-flex min-h-[32px] items-center text-[13px] text-mute hover:text-white">Results archive</Link> : null}
              </div>
            )}
          </section>
        </aside>
      </div>
    </Page>
  )
}
