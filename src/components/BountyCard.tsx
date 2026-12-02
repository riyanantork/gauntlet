import { motion } from 'framer-motion'
import { Flag, Hourglass, Trophy, Users } from 'lucide-react'
import { colorway } from '@/lib/categories'
import { Link, paths } from '@/lib/router'
import type { Bounty, Category } from '@/lib/types'
import { useNow } from '@/hooks/data'
import { acceptsEntries, phaseOf } from '@/lib/lifecycle'
import { Countdown, EscrowChip, PhasePill, Prize } from './bits'

function seeded(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
}

export function PosterArt({ category, seed }: { category: Category; seed: string }) {
  const cw = colorway(category)
  const r = seeded(seed + category)
  const shapes: JSX.Element[] = []
  if (category === 'Games') {
    for (let i = 0; i < 9; i++)
      shapes.push(<rect key={i} x={r() * 300} y={r() * 180} width={18 + r() * 34} height={18 + r() * 34} rx={4} fill={cw.accent} opacity={0.12 + r() * 0.3} transform={`rotate(${r() * 45} 150 90)`} />)
  } else if (category === 'Design') {
    for (let i = 0; i < 5; i++)
      shapes.push(<circle key={i} cx={r() * 300} cy={r() * 180} r={26 + r() * 70} fill={i % 2 ? cw.accent : '#fff'} opacity={0.1 + r() * 0.2} />)
  } else if (category === 'Writing') {
    for (let i = 0; i < 9; i++)
      shapes.push(<rect key={i} x={-20} y={i * 22 + r() * 8} width={340} height={5 + r() * 7} rx={3} fill={cw.accent} opacity={0.12 + r() * 0.2} transform="rotate(-8 150 90)" />)
  } else if (category === 'Data') {
    for (let x = 0; x < 15; x++)
      for (let y = 0; y < 9; y++)
        shapes.push(<circle key={`${x}-${y}`} cx={12 + x * 21} cy={12 + y * 21} r={1.6 + r() * 2.6} fill={cw.accent} opacity={0.18 + r() * 0.35} />)
  } else {
    for (let i = 0; i < 8; i++)
      shapes.push(<rect key={i} x={r() * 260} y={i * 24 + 6} width={30 + r() * 120} height={10} rx={5} fill={cw.accent} opacity={0.14 + r() * 0.28} />)
  }
  return (
    <svg viewBox="0 0 300 180" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
      {shapes}
    </svg>
  )
}

export function BountyCard({ bounty, index = 0 }: { bounty: Bounty; index?: number }) {
  const now = useNow()
  const phase = phaseOf(bounty, now)
  const cw = colorway(bounty.category)
  const Icon = cw.icon
  const live = acceptsEntries(phase)
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ type: 'spring', stiffness: 260, damping: 26, delay: Math.min(index, 6) * 0.04 }}
      whileHover={{ y: -6, rotate: index % 2 ? 0.7 : -0.7 }}
      whileTap={{ scale: 0.985 }}
      className="h-full"
    >
      <div
        className="group relative flex h-full flex-col overflow-hidden rounded-[26px] border border-white/10 bg-panel shadow-[0_8px_0_0_rgba(0,0,0,0.35)] transition-shadow hover:shadow-[0_14px_0_0_rgba(0,0,0,0.35)]"
      >
        <div className="relative flex h-60 flex-col justify-between overflow-hidden p-4" style={{ background: `linear-gradient(135deg, ${cw.from}, ${cw.to})`, color: cw.ink }}>
          <PosterArt category={bounty.category} seed={bounty.id} />
          <Icon size={150} strokeWidth={1.2} className="absolute -right-6 -top-4 rotate-12 opacity-[0.16] transition-transform duration-500 group-hover:rotate-[20deg] group-hover:scale-110" />
          <div className="relative flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-ink" style={{ background: cw.chip }}>
              <Icon size={13} strokeWidth={2.6} />
              {bounty.category}
            </span>
            <PhasePill phase={phase} />
          </div>
          <div className="relative">
            <div className="text-[10px] font-bold uppercase tracking-[0.18em] opacity-80">Prize pool · USDC</div>
            <Prize amount={bounty.prize} size="lg" className="drop-shadow-[0_3px_0_rgba(0,0,0,0.25)]" />
            <div className="mt-2.5">
              {live ? (
                <Countdown deadline={bounty.deadline} variant="tiles" className="max-w-[260px] text-white" />
              ) : (
                <div className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-sm font-bold text-white backdrop-blur-sm">
                  {phase === 'judging' ? <Hourglass size={15} /> : <Flag size={15} />}
                  {phase === 'judging' ? 'Entries locked. Judging' : phase === 'completed' ? `Paid out ${fmtShort(bounty.deadline)}` : `Closed ${fmtShort(bounty.deadline)}`}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-1 flex-col p-4">
          <h3 className="line-clamp-2 min-h-[2.6em] break-words font-display text-lg font-bold leading-tight">
            <Link to={paths.bounty(bounty.id)} className="after:absolute after:inset-0 after:z-0 after:content-['']">
              {bounty.title}
            </Link>
          </h3>
          <p className="mt-1 truncate text-xs text-mute">Hosted by {bounty.hostLabel}</p>
          <div className="mt-auto flex items-center justify-between gap-2 pt-4 text-[13px]">
            <span className="flex items-center gap-3 text-white/85">
              <span className="flex items-center gap-1.5">
                <Trophy size={14} className="text-sun" />
                <b className="tnum">{bounty.places}</b> {bounty.places === 1 ? 'place' : 'places'}
              </span>
              <span className="flex items-center gap-1.5">
                <Users size={14} className="text-cyan" />
                <b className="tnum">{bounty.entryCount}</b> {bounty.entryCount === 1 ? 'entry' : 'entries'}
              </span>
            </span>
            <EscrowChip bounty={bounty} />
          </div>
        </div>
      </div>
    </motion.div>
  )
}

const fmtShort = (ms: number) => new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

export function BountyCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-[26px] border border-white/10 bg-panel">
      <div className="skeleton !rounded-none h-60" />
      <div className="space-y-3 p-4">
        <div className="skeleton h-5 w-4/5" />
        <div className="skeleton h-3 w-2/5" />
        <div className="skeleton mt-4 h-4 w-full" />
      </div>
    </div>
  )
}
