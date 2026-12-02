import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Coins, Flag, Lock, Plus, Search, Sparkles, Trophy, Users } from 'lucide-react'
import { BountyCard, BountyCardSkeleton } from '@/components/BountyCard'
import { Countdown, Prize } from '@/components/bits'
import { Page } from '@/components/Layout'
import { Ticker } from '@/components/Ticker'
import { Button, EmptyState, SectionHeader } from '@/components/ui'
import { useAppData } from '@/hooks/appDataContext'
import { useNow } from '@/hooks/data'
import { acceptsEntries, phaseOf } from '@/lib/lifecycle'
import { colorway } from '@/lib/categories'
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
            whileHover={{ scale: 1.05, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 160, damping: 14, delay: 0.15 * i }}
            className={`absolute ${pos[i]} w-64`}
          >
            <Link
              to={paths.bounty(b.id)}
              tabIndex={-1}
              className="relative block animate-floaty overflow-hidden rounded-[26px] border border-white/20 p-4 shadow-[0_10px_0_0_rgba(0,0,0,0.4)]"
              style={{ background: `linear-gradient(135deg, ${cw.from}, ${cw.to})`, color: cw.ink, animationDelay: `${i * 0.6}s` }}
            >
              <Icon size={110} strokeWidth={1.2} className="absolute -right-4 -top-3 rotate-12 opacity-20" />
              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink" style={{ background: cw.chip }}>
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
    <div className="no-scrollbar mx-auto -mt-4 mb-8 flex max-w-7xl snap-x gap-3 overflow-x-auto px-4 pb-2 sm:px-6 lg:hidden" aria-label="Biggest pools right now">
      {items.map((b) => {
        const cw = colorway(b.category)
        return (
          <Link
            key={b.id}
            to={paths.bounty(b.id)}
            className="relative w-60 shrink-0 snap-start overflow-hidden rounded-3xl p-4 shadow-[0_6px_0_0_rgba(0,0,0,0.4)]"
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

function Stat({ icon: Icon, label, value, prefix }: { icon: typeof Coins; label: string; value: number; prefix?: boolean }) {
  return (
    <div className="flex items-center gap-4 rounded-3xl border border-white/10 bg-white/[0.04] p-5">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-lime/15 text-lime">
        <Icon size={24} />
      </span>
      <div>
        {prefix ? <Prize amount={value} size="md" count /> : <span className="score-num text-3xl">{value.toLocaleString('en-US')}</span>}
        <div className="mt-1 text-xs font-bold uppercase tracking-widest text-mute">{label}</div>
      </div>
    </div>
  )
}

function Row({ bounties, loading }: { bounties: Bounty[]; loading: boolean }) {
  if (loading)
    return (
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <BountyCardSkeleton key={i} />
        ))}
      </div>
    )
  if (bounties.length === 0)
    return (
      <EmptyState
        icon={Search}
        title="Nothing here right now"
        body="New bounties land all the time. Host the next one and set the prize."
        action={<Button icon={Plus} onClick={() => navigate(paths.create)}>Create a bounty</Button>}
      />
    )
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {bounties.map((b, i) => (
        <BountyCard key={b.id} bounty={b} index={i} />
      ))}
    </div>
  )
}

export default function Home() {
  const { bounties, isLoading, stats, wins } = useAppData()
  const now = useNow()
  const open = bounties.filter((b) => acceptsEntries(phaseOf(b, now)))
  const openNow = open.slice(0, 6)
  const ending = [...open].sort((a, b) => a.deadline - b.deadline).slice(0, 3)
  const biggest = [...open].sort((a, b) => b.prize - a.prize).slice(0, 3)
  const heroItems = [...open].sort((a, b) => b.prize - a.prize)

  useEffect(() => {
    if (isLoading || window.location.hash !== '#open-now') return
    const t = setTimeout(() => document.getElementById('open-now')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120)
    return () => clearTimeout(t)
  }, [isLoading])

  return (
    <>
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-14 pt-12 sm:px-6 sm:pt-20 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <motion.span
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 rounded-full border border-lime/30 bg-lime/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-lime"
            >
              <Sparkles size={14} /> Prizes locked in escrow, paid in USDC
            </motion.span>
            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 140, damping: 18, delay: 0.05 }}
              className="mt-5 font-display text-[44px] font-bold uppercase leading-[0.95] sm:text-7xl lg:text-[84px]"
            >
              Win <span className="text-lime">real prizes</span> for real work.
            </motion.h1>
            <p className="mt-6 max-w-xl text-lg text-white/75">
              Hosts fund the prize pool up front. Makers enter with their best work. When the clock runs out, the top finishers are paid automatically, onchain.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" icon={Search} onClick={() => navigate(paths.browse)}>
                Browse Bounties
              </Button>
              <Button size="lg" variant="pink" icon={Plus} onClick={() => navigate(paths.create)}>
                Create a Bounty
              </Button>
            </div>
          </div>
          <HeroStack items={heroItems} />
        </div>
        <FeaturedStrip items={heroItems.slice(0, 4)} />
        <div className="mx-auto grid max-w-7xl gap-3 px-4 pb-10 sm:grid-cols-3 sm:px-6">
          <Stat icon={Coins} label="USDC paid out" value={stats.totalPaid} prefix />
          <Stat icon={Flag} label="Bounties completed" value={stats.completed} />
          <Stat icon={Users} label="Makers paid" value={stats.makersPaid} />
        </div>
        <Ticker wins={wins} />
      </section>

      <Page className="space-y-16">
        <section id="open-now" className="scroll-mt-28">
          <SectionHeader
            title="Open now"
            sub="Fresh competitions you can enter today."
            action={<Link to={paths.browse} className="inline-flex items-center gap-1 text-sm font-bold text-lime">See all <ArrowRight size={15} /></Link>}
          />
          <Row bounties={openNow} loading={isLoading} />
        </section>
        <section>
          <SectionHeader
            title="Ending soon"
            sub="The clock is ticking on these. Deadlines are hard."
            action={<Link to={`${paths.browse}?sort=ending`} className="inline-flex items-center gap-1 text-sm font-bold text-lime">See all <ArrowRight size={15} /></Link>}
          />
          <Row bounties={ending} loading={isLoading} />
        </section>
        <section>
          <SectionHeader
            title="Biggest pools"
            sub="Where the real money is."
            action={<Link to={`${paths.browse}?sort=prize`} className="inline-flex items-center gap-1 text-sm font-bold text-lime">See all <ArrowRight size={15} /></Link>}
          />
          <Row bounties={biggest} loading={isLoading} />
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {[
            { icon: Lock, color: 'text-lime', title: 'Fund it', body: 'The host locks the full prize in escrow before the bounty goes live. No promises, only funded pools.' },
            { icon: Trophy, color: 'text-sun', title: 'Compete', body: 'Makers submit links and files before a hard deadline. Scores land on a live leaderboard.' },
            { icon: Coins, color: 'text-pink', title: 'Get paid', body: 'When results are final, the contract splits the pool across the paid places. Check every payout on the explorer.' },
          ].map((s, i) => (
            <div key={s.title} className="rounded-3xl border border-white/10 bg-white/[0.04] p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5">
                  <s.icon size={20} className={s.color} />
                </span>
                <span className="score-num text-3xl text-white/20">0{i + 1}</span>
              </div>
              <h3 className="mt-4 font-display text-xl font-bold">{s.title}</h3>
              <p className="mt-1 text-sm text-mute">{s.body}</p>
            </div>
          ))}
        </section>

        <section className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-violet via-pink to-tangerine p-8 sm:p-12">
          <h2 className="max-w-xl font-display text-4xl font-bold uppercase leading-none sm:text-5xl">Got a task worth a prize?</h2>
          <p className="mt-3 max-w-md text-white/85">Describe it, fund the pool, set the deadline. The best work comes to you.</p>
          <Button size="lg" className="mt-6 !bg-ink text-white" icon={Plus} onClick={() => navigate(paths.create)}>
            Create a Bounty
          </Button>
        </section>
      </Page>
    </>
  )
}
