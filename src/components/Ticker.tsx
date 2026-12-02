import { motion } from 'framer-motion'
import type { WinEvent } from '@/hooks/aggregate'
import { Link, paths } from '@/lib/router'
import { ordinal, timeAgo, usd } from '@/lib/format'
import { Avatar } from './ui'

function Item({ w }: { w: WinEvent }) {
  return (
    <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.99 }} transition={{ duration: 0.18, ease: 'easeOut' }} className="shrink-0">
      <Link
        to={paths.bounty(w.bountyId)}
        className="flex min-h-[56px] items-center gap-3 rounded-2xl border border-white/10 bg-panel py-2 pl-2 pr-4 lift"
      >
        <Avatar seed={w.maker} label={w.makerLabel} size={36} />
        <span className="min-w-0">
          <span className="flex items-baseline gap-2">
            <b className="max-w-[9rem] truncate text-sm">{w.makerLabel}</b>
            <span className="score-num text-lg text-lime">{usd(w.amount)}</span>
          </span>
          <span className="block max-w-[15rem] truncate text-xs text-mute">
            {ordinal(w.rank)} place · {w.title} · {timeAgo(w.at)}
          </span>
        </span>
      </Link>
    </motion.div>
  )
}

/** Recent payouts, newest first. Pauses on hover. */
export function Ticker({ wins }: { wins: WinEvent[] }) {
  if (wins.length === 0) return null
  const items = wins.slice(0, 16)
  return (
    <section aria-label="Recent payouts" className="relative border-y border-white/10 bg-black/30 py-4">
      <div className="mx-auto mb-3 flex max-w-7xl flex-wrap items-center gap-x-2 gap-y-1 px-4 sm:px-6">
        <span className="h-2 w-2 animate-pulseDot rounded-full bg-lime" />
        <h2 className="font-display text-sm font-bold uppercase tracking-[0.18em] text-white">Recent payouts</h2>
        <span className="text-xs text-mute">Latest finished bounties, top places first</span>
      </div>
      <div className="overflow-hidden py-1">
        <div className="flex w-max animate-marquee will-change-transform hover:[animation-play-state:paused]" style={{ animationDuration: `${items.length * 4}s` }}>
          {['a', 'b'].map((g) => (
            <div key={g} className="flex shrink-0 gap-3 pr-3" aria-hidden={g === 'b' || undefined}>
              {items.map((w) => (
                <Item key={`${g}-${w.key}`} w={w} />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-ink to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-ink to-transparent" />
    </section>
  )
}
