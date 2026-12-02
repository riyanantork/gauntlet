import { motion } from 'framer-motion'
import { Trophy } from 'lucide-react'
import type { WinEvent } from '@/hooks/aggregate'
import { Link, paths } from '@/lib/router'
import { usd, timeAgo } from '@/lib/format'
import { Avatar } from './ui'

export function Ticker({ wins }: { wins: WinEvent[] }) {
  if (wins.length === 0) return null
  const items = wins.slice(0, 14)
  const row = (suffix: string) =>
    items.map((w) => (
      <motion.div key={w.key + suffix} whileHover={{ scale: 1.05, y: -2 }} whileTap={{ scale: 0.97 }} transition={{ type: 'spring', stiffness: 400, damping: 18 }} className="shrink-0">
      <Link
        to={paths.bounty(w.bountyId)}
        className="flex min-h-[44px] items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] py-1.5 pl-1.5 pr-4 text-sm hover:border-lime/40"
      >
        <Avatar seed={w.maker} label={w.makerLabel} size={28} />
        <span className="font-bold">{w.makerLabel}</span>
        <span className="text-mute">won</span>
        <span className="score-num text-lime">{usd(w.amount)}</span>
        <span className="hidden text-mute md:inline">· {w.title.length > 34 ? w.title.slice(0, 34) + '…' : w.title}</span>
        <span className="text-xs text-mute">{timeAgo(w.at)}</span>
      </Link>
      </motion.div>
    ))
  return (
    <div className="relative overflow-hidden border-y border-white/10 bg-panel/60 py-3" aria-label="Recent winners">
      <div className="mx-auto mb-2 flex max-w-7xl items-center gap-2 px-4 text-xs font-bold uppercase tracking-[0.18em] text-lime sm:px-6">
        <Trophy size={13} /> Recent winners
      </div>
      <div className="group flex w-max animate-marquee gap-3 hover:[animation-play-state:paused]">
        {row('a')}
        {row('b')}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-ink to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-ink to-transparent" />
    </div>
  )
}
