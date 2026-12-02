import type { WinEvent } from '@/hooks/aggregate'
import { Link, paths } from '@/lib/router'
import { ordinal, timeAgo, usd } from '@/lib/format'

function Item({ w }: { w: WinEvent }) {
  return (
    <Link to={paths.bounty(w.bountyId)} className="group flex shrink-0 items-baseline gap-2 whitespace-nowrap py-3 text-[13px]">
      <span className="font-medium">{w.makerLabel}</span>
      <span className="fig tnum text-lime">{usd(w.amount)}</span>
      <span className="max-w-[18rem] truncate text-mute group-hover:text-white">
        {ordinal(w.rank)} · {w.title}
      </span>
      <span className="text-xs text-mute/70">{timeAgo(w.at)}</span>
      <span className="ml-6 h-3 w-px bg-edge" aria-hidden />
    </Link>
  )
}

/** Recent payouts: maker, amount, place and bounty. Pauses on hover. */
export function Ticker({ wins }: { wins: WinEvent[] }) {
  if (wins.length === 0) return null
  const items = wins.slice(0, 16)
  const row = (k: string) => items.map((w) => <Item key={w.key + k} w={w} />)
  return (
    <section aria-label="Recent payouts" className="relative flex items-center border-y border-edge bg-panel/50">
      <span className="z-10 shrink-0 bg-ink px-4 py-3 text-xs font-medium text-mute sm:px-6">Recent payouts</span>
      <div className="relative min-w-0 flex-1 overflow-hidden">
        <div className="flex w-max animate-marquee gap-6 hover:[animation-play-state:paused]">
          {row('a')}
          {row('b')}
        </div>
        <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-ink/80 to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-ink/80 to-transparent" />
      </div>
    </section>
  )
}
