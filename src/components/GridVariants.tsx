import { motion } from 'framer-motion'
import { ArrowRight, Crown, Flame, Trophy, Users } from 'lucide-react'
import clsx from 'clsx'
import { colorway } from '@/lib/categories'
import { Link, paths } from '@/lib/router'
import { useNow } from '@/hooks/data'
import { remaining, usd } from '@/lib/format'
import type { Bounty } from '@/lib/types'
import { Countdown, EscrowChip, Prize } from './bits'

/** Ending Soon: deadline-first rows. The countdown is the largest thing on the row. */
export function UrgentCard({ bounty, index }: { bounty: Bounty; index: number }) {
  const now = useNow()
  const r = remaining(bounty.deadline, now)
  const critical = r.total < 3_600_000
  const cw = colorway(bounty.category)
  const Icon = cw.icon
  return (
    <motion.article
      initial={{ opacity: 0, x: -24 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true, margin: '-30px' }}
      transition={{ type: 'spring', stiffness: 240, damping: 24, delay: index * 0.07 }}
      whileHover={{ x: 4 }}
      className={clsx(
        'group relative grid gap-4 overflow-hidden rounded-3xl border p-4 transition-[filter] duration-200 hover:brightness-110 sm:p-5 md:grid-cols-[minmax(0,19rem)_1fr_auto] md:items-center md:gap-6',
        critical ? 'border-pink/60 bg-gradient-to-r from-pink/20 via-panel to-panel' : 'border-tangerine/40 bg-gradient-to-r from-tangerine/15 via-panel to-panel',
      )}
    >
      <span className={clsx('absolute inset-y-0 left-0 w-1.5', critical ? 'animate-pulseDot bg-pink' : 'bg-tangerine')} aria-hidden />
      <div className="pl-2">
        <div className={clsx('mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em]', critical ? 'text-pink' : 'text-tangerine')}>
          <Flame size={13} /> {critical ? 'Under an hour left' : 'Closes in'}
        </div>
        <Countdown deadline={bounty.deadline} variant="boxes" className="w-full" />
      </div>
      <div className="min-w-0 pl-2 md:pl-0">
        <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-ink" style={{ background: cw.chip, color: cw.chipInk }}>
          <Icon size={12} strokeWidth={2.6} /> {bounty.category}
        </span>
        <h3 className="mt-2 break-words font-display text-xl font-bold leading-tight">
          <Link to={paths.bounty(bounty.id)} className="after:absolute after:inset-0 after:content-['']">
            {bounty.title}
          </Link>
        </h3>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/75">
          <span className="flex items-center gap-1.5"><Users size={14} className="text-cyan" /><b className="tnum">{bounty.entryCount}</b> {bounty.entryCount === 1 ? 'entry' : 'entries'}</span>
          <span className="flex items-center gap-1.5"><Trophy size={14} className="text-sun" /><b className="tnum">{bounty.places}</b> paid {bounty.places === 1 ? 'place' : 'places'}</span>
          <EscrowChip bounty={bounty} />
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 pl-2 md:flex-col md:items-end md:pl-0">
        <Prize amount={bounty.prize} size="md" className="text-lime" />
        <span className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-white px-4 font-display text-sm font-bold text-ink transition-transform group-hover:translate-x-0.5">
          Enter now <ArrowRight size={15} />
        </span>
      </div>
    </motion.article>
  )
}

/** Biggest Pools: a ranked board. Bar length is the pool relative to the largest one on the board. */
export function RankRow({ bounty, rank, max }: { bounty: Bounty; rank: number; max: number }) {
  const cw = colorway(bounty.category)
  const top = rank === 1
  const pct = Math.max(6, Math.round((bounty.prize / max) * 100))
  const split = bounty.payoutBps.slice(0, 3).map((b) => `${b / 100}%`).join(' / ')
  return (
    <motion.li
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-30px' }}
      transition={{ type: 'spring', stiffness: 260, damping: 24, delay: (rank - 1) * 0.06 }}
      whileHover={{ scale: 1.012 }}
      className={clsx(
        'group relative flex items-center gap-3 overflow-hidden rounded-2xl border px-3 py-3 sm:gap-5 sm:px-5 sm:py-4',
        top ? 'border-sun/50 bg-gradient-to-r from-sun/20 via-panel to-panel transition-[filter] duration-200 hover:brightness-110' : 'lift border-white/10 bg-panel',
      )}
    >
      <span className={clsx('score-num w-12 shrink-0 text-center text-4xl sm:w-16 sm:text-6xl', top ? 'text-sun' : 'text-white/25')}>
        {top ? <Crown size={26} className="mx-auto mb-0.5 text-sun" /> : null}
        {rank}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-mute">
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: cw.from }} />
          {bounty.category}
          <span className="hidden sm:inline">· {bounty.places} places · {split}</span>
        </div>
        <h3 className="mt-0.5 break-words font-display text-base font-bold leading-tight sm:text-lg">
          <Link to={paths.bounty(bounty.id)} className="after:absolute after:inset-0 after:content-['']">
            {bounty.title}
          </Link>
        </h3>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden>
          <motion.div
            className="h-full rounded-full"
            style={{ background: `linear-gradient(90deg, ${cw.from}, ${cw.to})` }}
            initial={{ width: 0 }}
            whileInView={{ width: `${pct}%` }}
            viewport={{ once: true }}
            transition={{ type: 'spring', stiffness: 80, damping: 18, delay: 0.15 + rank * 0.05 }}
          />
        </div>
      </div>
      <div className="shrink-0 text-right">
        <Prize amount={bounty.prize} size="md" className={top ? 'text-sun' : 'text-white'} />
        <div className="mt-1 text-xs text-mute">{bounty.entryCount} {bounty.entryCount === 1 ? 'entry' : 'entries'} · <span className="tnum">{usd(Math.round(bounty.prize / bounty.places))}</span> avg place</div>
        <EscrowChip bounty={bounty} />
      </div>
    </motion.li>
  )
}
