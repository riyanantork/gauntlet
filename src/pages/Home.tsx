import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, ExternalLink, FileText, Gavel, Layers, Lock, Plus, Search, ShieldCheck, Sparkles, Timer, Users, Wallet } from 'lucide-react'
import { BountyCard, BountyCardSkeleton } from '@/components/BountyCard'
import { Countdown, Prize } from '@/components/bits'
import { RankRow, UrgentCard } from '@/components/GridVariants'
import { Page } from '@/components/Layout'
import { Ticker } from '@/components/Ticker'
import { Button, EmptyState, SectionHeader, Skeleton } from '@/components/ui'
import { useAppData } from '@/hooks/appDataContext'
import { useNow } from '@/hooks/data'
import { colorway } from '@/lib/categories'
import { shortAddr } from '@/lib/format'
import { addrUrl, ESCROW_ADDRESS } from '@/lib/escrow'
import { acceptsEntries, phaseOf } from '@/lib/lifecycle'
import { Link, navigate, paths } from '@/lib/router'
import type { Bounty } from '@/lib/types'

function HeroStack({ items }: { items: Bounty[] }) {
  const rot = [-7, 4, -2]
  const pos = ['left-0 top-8', 'left-24 top-0 sm:left-32', 'left-8 top-40 sm:left-16']
  return (
    <div className="relative mx-auto hidden h-[420px] w-full max-w-md lg:block">
      {items.slice(0, 3).map((b, i) => {
        const cw = colorway(b.category)
        const Icon = cw.icon
        return (
          <motion.div
            key={b.id}
            initial={{ opacity: 0, y: 40, rotate: 0 }}
            animate={{ opacity: 1, y: 0, rotate: rot[i] }}
            whileHover={{ scale: 1.03, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 160, damping: 14, delay: 0.15 * i }}
            className={`absolute ${pos[i]} w-64`}
          >
            <Link
              to={paths.bounty(b.id)}
              tabIndex={-1}
              className="relative block animate-floaty overflow-hidden rounded-3xl border border-white/25 p-4 shadow-[0_0_0_1px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.35),0_18px_36px_-14px_rgba(0,0,0,0.75)]"
              style={{ background: `linear-gradient(135deg, ${cw.from}, ${cw.to})`, color: cw.ink, animationDelay: `${i * 0.6}s` }}
            >
              <Icon size={110} strokeWidth={1.2} className="absolute -right-4 -top-3 rotate-12 opacity-20" />
              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink" style={{ background: cw.chip, color: cw.chipInk }}>
                {b.category}
              </span>
              <div className="mt-8 text-[10px] font-bold uppercase tracking-[0.18em] opacity-80">Prize pool</div>
              <Prize amount={b.prize} size="lg" />
              <div className="mt-2 line-clamp-1 text-sm font-bold">{b.title}</div>
            </Link>
          </motion.div>
        )
      })}
    </div>
  )
}

function FeaturedStrip({ items }: { items: Bounty[] }) {
  if (items.length === 0) return null
  return (
    <div className="no-scrollbar mx-auto -mt-4 mb-8 flex max-w-7xl snap-x gap-3 overflow-x-auto px-4 pb-2 sm:px-6 lg:hidden" aria-label="Largest open pools">
      {items.map((b) => {
        const cw = colorway(b.category)
        return (
          <Link
            key={b.id}
            to={paths.bounty(b.id)}
            className="relative w-60 shrink-0 snap-start overflow-hidden rounded-3xl border border-white/25 p-4 shadow-[0_0_0_1px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.35),0_18px_36px_-14px_rgba(0,0,0,0.75)]"
            style={{ background: `linear-gradient(135deg, ${cw.from}, ${cw.to})`, color: cw.ink }}
          >
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] opacity-80">{b.category}</span>
            <Prize amount={b.prize} size="md" className="mt-1 block" />
            <div className="mt-1 line-clamp-1 text-sm font-bold">{b.title}</div>
            <Countdown deadline={b.deadline} className="mt-2 text-sm text-white" />
          </Link>
        )
      })}
    </div>
  )
}

function Tile({ icon: Icon, label, children }: { icon: typeof Lock; label: string; children: React.ReactNode }) {
  return (
    <div className="lift rounded-3xl border border-white/10 bg-white/[0.04] p-5">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-mute">
        <Icon size={15} className="text-lime" /> {label}
      </div>
      <div className="mt-3">{children}</div>
    </div>
  )
}

/** Totals come from the escrow contract only. With no onchain bounties yet there is nothing to total, so say that. */
function OnchainStats() {
  const { stats, isLoading, chainCount } = useAppData()
  if (isLoading)
    return (
      <div className="mx-auto grid max-w-7xl gap-3 px-4 pb-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28 !rounded-3xl" />)}
      </div>
    )
  if (chainCount === 0)
    return (
      <div className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
        <div className="flex flex-col gap-4 rounded-3xl border border-lime/30 bg-lime/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-lime/15 text-lime"><ShieldCheck size={24} /></span>
            <div>
              <h2 className="font-display text-xl font-bold">The escrow contract is live on Arc Testnet</h2>
              <p className="mt-1 max-w-xl text-sm text-white/75">No bounty has been funded onchain yet. Totals for escrow, payouts and makers paid appear here once the first one is.</p>
            </div>
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:items-end">
            <Button icon={Plus} onClick={() => navigate(paths.create)}>Fund the first pool</Button>
            <a href={addrUrl(ESCROW_ADDRESS)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center gap-1 text-sm font-bold text-lime hover:underline">
              Read the contract <ExternalLink size={13} />
            </a>
          </div>
        </div>
      </div>
    )
  return (
    <div className="mx-auto grid max-w-7xl gap-3 px-4 pb-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
      <Tile icon={Lock} label="In escrow now"><Prize amount={stats.escrowed} size="md" count /></Tile>
      <Tile icon={Wallet} label="USDC paid out"><Prize amount={stats.paidOut} size="md" count /></Tile>
      <Tile icon={Layers} label="Bounties hosted"><span className="score-num text-3xl">{stats.hosted.toLocaleString('en-US')}</span><span className="ml-2 text-sm text-mute">{stats.completed} completed</span></Tile>
      <Tile icon={Users} label="Makers paid"><span className="score-num text-3xl">{stats.makersPaid.toLocaleString('en-US')}</span></Tile>
    </div>
  )
}

/** Three live facts read from the escrow contract. Nothing here is a sample number. */
function FundingStrip() {
  const { stats, isLoading, isError } = useAppData()
  const live = !isLoading && !isError
  return (
    <div className="mx-auto max-w-7xl px-4 pb-8 sm:px-6">
      <div className="grid overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] sm:grid-cols-3 sm:divide-x sm:divide-white/10" aria-label="Funding status">
        <div className="p-5">
          <div className="text-xs font-bold uppercase tracking-widest text-mute">Contract status</div>
          {isLoading ? (
            <Skeleton className="mt-3 h-6 w-56" />
          ) : (
            <a href={addrUrl(ESCROW_ADDRESS)} target="_blank" rel="noopener noreferrer" className="group mt-3 block min-h-[44px]">
              <span className="flex items-center gap-2 font-display text-lg font-bold leading-tight">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${live ? 'animate-pulseDot bg-lime' : 'bg-sun'}`} />
                {live ? 'Escrow contract live on Arc Testnet' : 'Escrow contract not responding'}
              </span>
              <span className="mt-1 inline-flex items-center gap-1 text-xs text-mute group-hover:text-white">
                {shortAddr(ESCROW_ADDRESS)} <ExternalLink size={11} />
              </span>
            </a>
          )}
        </div>
        <div className="border-t border-white/10 p-5 sm:border-t-0">
          <div className="text-xs font-bold uppercase tracking-widest text-mute">Bounties funded onchain</div>
          {isLoading ? <Skeleton className="mt-3 h-9 w-16" /> : <div className="score-num mt-2 text-4xl">{stats.hosted.toLocaleString('en-US')}</div>}
        </div>
        <div className="border-t border-white/10 p-5 sm:border-t-0">
          <div className="text-xs font-bold uppercase tracking-widest text-mute">USDC currently in escrow</div>
          {isLoading ? <Skeleton className="mt-3 h-9 w-28" /> : <Prize amount={stats.escrowed} size="md" count className="mt-2 text-4xl" />}
        </div>
      </div>
    </div>
  )
}

function Loading({ n, variant }: { n: number; variant: 'grid' | 'rows' }) {
  if (variant === 'rows')
    return <div className="space-y-3">{Array.from({ length: n }).map((_, i) => <Skeleton key={i} className="h-28 !rounded-3xl" />)}</div>
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: n }).map((_, i) => <BountyCardSkeleton key={i} />)}
    </div>
  )
}

function SeeAll({ to }: { to: string }) {
  return (
    <Link to={to} className="inline-flex min-h-[44px] shrink-0 items-center gap-1 text-sm font-bold text-lime hover:underline">
      See all <ArrowRight size={15} />
    </Link>
  )
}

const STEPS = [
  { icon: Lock, color: 'text-lime', title: 'The prize moves into escrow at publish', body: 'The host picks 1 to 10 paid places and a split. Publishing transfers the full USDC pool to the escrow contract on Arc Testnet before the first entry can arrive.' },
  { icon: Timer, color: 'text-tangerine', title: 'Entries close at the second on the clock', body: 'Makers attach links, files and a note. At the deadline entries lock, and the host scores each one from 0 to 100 on a public leaderboard.' },
  { icon: Gavel, color: 'text-sun', title: 'One transaction pays every place', body: 'Publishing results pays all winning places together. If the host goes quiet for 14 days, anyone can settle from the scores already posted.' },
]

export default function Home() {
  const { bounties, isLoading, wins } = useAppData()
  const now = useNow()
  const live = bounties.filter((b) => acceptsEntries(phaseOf(b, now)))
  const openNow = live.slice(0, 6)
  const ending = [...live].sort((a, b) => a.deadline - b.deadline).slice(0, 4)
  const biggest = [...live].sort((a, b) => b.prize - a.prize).slice(0, 5)
  const heroItems = [...live].sort((a, b) => b.prize - a.prize)

  useEffect(() => {
    if (isLoading || window.location.hash !== '#open-now') return
    const t = setTimeout(() => document.getElementById('open-now')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120)
    return () => clearTimeout(t)
  }, [isLoading])

  return (
    <>
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-12 pt-12 sm:px-6 sm:pt-20 lg:grid-cols-[1.25fr_1fr]">
          <div>
            <motion.span initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-2 rounded-full border border-lime/30 bg-lime/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-lime">
              <Sparkles size={14} /> USDC prize pools, escrowed on Arc Testnet
            </motion.span>
            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 140, damping: 18, delay: 0.05 }}
              className="mt-5 font-display text-[42px] font-bold uppercase leading-[0.95] sm:text-6xl lg:text-[76px]"
            >
              Post the brief. <span className="text-lime">Lock the prize.</span> Pay the best work.
            </motion.h1>
            <p className="mt-6 max-w-xl text-lg text-white/75">
              Gauntlet runs open bounty competitions for design, games, writing, data and code. Hosts fund the pool before entries open, makers submit links and files before a hard deadline, and the contract pays the top places.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" icon={Search} onClick={() => navigate(paths.browse)}>Browse Bounties</Button>
              <Button size="lg" variant="pink" icon={Plus} onClick={() => navigate(paths.create)}>Create a Bounty</Button>
            </div>
          </div>
          <HeroStack items={heroItems} />
        </div>
        <FeaturedStrip items={heroItems.slice(0, 4)} />
        <FundingStrip />
        <Ticker wins={wins} />
        <div className="pt-8">
          <OnchainStats />
        </div>
      </section>

      <Page className="space-y-16">
        <section id="open-now" className="scroll-mt-28">
          <SectionHeader title="Open now" sub="Bounties funded through the escrow contract are listed first." action={<SeeAll to={paths.browse} />} />
          {isLoading ? (
            <Loading n={6} variant="grid" />
          ) : openNow.length === 0 ? (
            <EmptyState icon={Search} title="No bounty is accepting entries" body="Every bounty has closed or is being judged." action={<Button icon={Plus} onClick={() => navigate(paths.create)}>Create a bounty</Button>} />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {openNow.map((b, i) => <BountyCard key={b.id} bounty={b} index={i} />)}
            </div>
          )}
        </section>

        <section>
          <SectionHeader title="Ending soon" sub="Sorted by deadline." action={<SeeAll to={`${paths.browse}?sort=ending`} />} />
          {isLoading ? (
            <Loading n={3} variant="rows" />
          ) : ending.length === 0 ? (
            <EmptyState icon={Timer} title="Nothing is about to close" />
          ) : (
            <div className="space-y-3">
              {ending.map((b, i) => <UrgentCard key={b.id} bounty={b} index={i} />)}
            </div>
          )}
        </section>

        <section>
          <SectionHeader title="Biggest pools" sub="Ranked by prize. The bar compares each pool to the largest." action={<SeeAll to={`${paths.browse}?sort=prize`} />} />
          {isLoading ? (
            <Loading n={5} variant="rows" />
          ) : biggest.length === 0 ? (
            <EmptyState icon={Layers} title="No open pools to rank" />
          ) : (
            <ol className="space-y-2.5">
              {biggest.map((b, i) => <RankRow key={b.id} bounty={b} rank={i + 1} max={biggest[0].prize} />)}
            </ol>
          )}
        </section>

        <section>
          <SectionHeader title="What happens to the money" />
          <div className="grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <motion.div key={s.title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ type: 'spring', stiffness: 240, damping: 24, delay: i * 0.08 }} className="lift rounded-3xl border border-white/10 bg-white/[0.04] p-6">
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/5"><s.icon size={21} className={s.color} /></span>
                  <span className="score-num text-3xl text-white/20">0{i + 1}</span>
                </div>
                <h3 className="mt-4 font-display text-xl font-bold leading-tight">{s.title}</h3>
                <p className="mt-2 text-sm text-mute">{s.body}</p>
              </motion.div>
            ))}
          </div>
          <Link to={paths.howItWorks} className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-lime hover:underline">
            <FileText size={15} /> Read the full rules, fees and fallbacks
          </Link>
        </section>

        <section className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-violet via-pink to-tangerine p-8 sm:p-12">
          <h2 className="max-w-2xl font-display text-3xl font-bold uppercase leading-none sm:text-5xl">Need a logo, a level, a dataset or a bug fixed?</h2>
          <Button size="lg" className="mt-6 !bg-ink text-white" icon={Plus} onClick={() => navigate(paths.create)}>Create a Bounty</Button>
        </section>
      </Page>
    </>
  )
}
