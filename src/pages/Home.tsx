import { useEffect } from 'react'
import { ArrowRight } from 'lucide-react'
import { BountyCard, BountyCardSkeleton } from '@/components/BountyCard'
import { RankRow, UrgentCard } from '@/components/GridVariants'
import { Page } from '@/components/Layout'
import { Ticker } from '@/components/Ticker'
import { Button, EmptyState, SectionHeader, Skeleton } from '@/components/ui'
import { useAppData } from '@/hooks/appDataContext'
import { useNow } from '@/hooks/data'
import { usd } from '@/lib/format'
import { acceptsEntries, phaseOf } from '@/lib/lifecycle'
import { Link, navigate, paths } from '@/lib/router'

/** Totals come from the escrow contract only. With nothing funded yet there is nothing to total. */
function OnchainStats() {
  const { stats, isLoading, chainCount } = useAppData()
  if (isLoading) return <Skeleton className="h-[76px] w-full" />
  if (chainCount === 0)
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-edge bg-panel px-4 py-3">
        <p className="text-sm text-mute">No pool has been funded onchain yet.</p>
        <Button size="sm" variant="outline" onClick={() => navigate(paths.create)}>
          Fund the first pool
        </Button>
      </div>
    )
  const cells: [string, string][] = [
    ['In escrow', usd(stats.escrowed)],
    ['Paid out', usd(stats.paidOut)],
    ['Bounties', `${stats.hosted} · ${stats.completed} done`],
    ['Makers paid', String(stats.makersPaid)],
  ]
  return (
    <dl className="grid grid-cols-2 divide-edge overflow-hidden rounded-xl border border-edge bg-panel sm:grid-cols-4 sm:divide-x [&>div:nth-child(n+3)]:border-t [&>div:nth-child(n+3)]:border-edge sm:[&>div:nth-child(n+3)]:border-t-0">
      {cells.map(([label, value]) => (
        <div key={label} className="px-4 py-3">
          <dt className="t-label">{label}</dt>
          <dd className="fig mt-1 text-xl">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function SeeAll({ to }: { to: string }) {
  return (
    <Link to={to} className="inline-flex min-h-[44px] shrink-0 items-center gap-1 text-[13px] text-mute hover:text-white sm:min-h-0">
      View all <ArrowRight size={13} />
    </Link>
  )
}

const STEPS = ['Host locks the prize in escrow', 'Makers submit before the deadline', 'Host scores, contract pays']

export default function Home() {
  const { bounties, isLoading, wins } = useAppData()
  const now = useNow()
  const live = bounties.filter((b) => acceptsEntries(phaseOf(b, now)))
  const openNow = live.slice(0, 6)
  const ending = [...live].sort((a, b) => a.deadline - b.deadline).slice(0, 4)
  const biggest = [...live].sort((a, b) => b.prize - a.prize).slice(0, 5)

  useEffect(() => {
    if (isLoading || window.location.hash !== '#open-now') return
    const t = setTimeout(() => document.getElementById('open-now')?.scrollIntoView({ block: 'start' }), 120)
    return () => clearTimeout(t)
  }, [isLoading])

  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pb-10 pt-12 sm:px-6 sm:pb-14 sm:pt-20">
        <h1 className="max-w-3xl text-[34px] font-semibold leading-[1.08] sm:text-5xl">
          Post the brief. Lock the prize. <span className="text-white/45">Pay the best work.</span>
        </h1>
        <p className="mt-4 text-[15px] text-mute">USDC prize pools, held in escrow on Arc Testnet.</p>
        <div className="mt-7 flex flex-col gap-2 sm:flex-row">
          <Button size="lg" onClick={() => navigate(paths.browse)}>
            Browse bounties
          </Button>
          <Button size="lg" variant="outline" onClick={() => navigate(paths.create)}>
            Create bounty
          </Button>
        </div>
      </section>

      <Ticker wins={wins} />

      <Page className="space-y-14">
        <OnchainStats />

        <section id="open-now" className="scroll-mt-20">
          <SectionHeader title="Open now" action={<SeeAll to={paths.browse} />} />
          {isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => <BountyCardSkeleton key={i} />)}
            </div>
          ) : openNow.length === 0 ? (
            <EmptyState title="No bounty is accepting entries." action={<Button onClick={() => navigate(paths.create)}>Create bounty</Button>} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {openNow.map((b, i) => <BountyCard key={b.id} bounty={b} index={i} />)}
            </div>
          )}
        </section>

        <section>
          <SectionHeader title="Ending soon" action={<SeeAll to={`${paths.browse}?sort=deadline`} />} />
          {isLoading ? (
            <Skeleton className="h-52 w-full" />
          ) : ending.length === 0 ? (
            <EmptyState title="Nothing is closing soon." />
          ) : (
            <div className="overflow-hidden rounded-xl border border-edge bg-panel">
              {ending.map((b) => <UrgentCard key={b.id} bounty={b} />)}
            </div>
          )}
        </section>

        <section>
          <SectionHeader title="Biggest pools" action={<SeeAll to={`${paths.browse}?sort=prize`} />} />
          {isLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : biggest.length === 0 ? (
            <EmptyState title="No open pools to rank." />
          ) : (
            <ol className="overflow-hidden rounded-xl border border-edge bg-panel">
              {biggest.map((b, i) => <RankRow key={b.id} bounty={b} rank={i + 1} max={biggest[0].prize} />)}
            </ol>
          )}
        </section>

        <section>
          <SectionHeader title="How it works" action={<SeeAll to={paths.howItWorks} />} />
          <ol className="grid gap-px overflow-hidden rounded-xl border border-edge bg-edge sm:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s} className="flex items-baseline gap-3 bg-panel px-4 py-4">
                <span className="fig text-sm text-mute">{i + 1}</span>
                <span className="text-sm">{s}</span>
              </li>
            ))}
          </ol>
        </section>
      </Page>
    </>
  )
}
