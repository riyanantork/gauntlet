import clsx from 'clsx'
import { useNow } from '@/hooks/data'
import { remaining, usd } from '@/lib/format'
import { Link, paths } from '@/lib/router'
import type { Bounty } from '@/lib/types'
import { colorway } from '@/lib/categories'
import { Countdown, EscrowChip, Prize } from './bits'

/** Ending Soon: the countdown leads each row. */
export function UrgentCard({ bounty }: { bounty: Bounty }) {
  const now = useNow()
  const r = remaining(bounty.deadline, now)
  const critical = r.total < 3_600_000
  return (
    <article className="row-hover relative grid items-center gap-x-6 gap-y-2 border-b border-edge px-4 py-3.5 last:border-b-0 md:grid-cols-[13rem_1fr_auto]">
      <div className={clsx('inline-flex w-fit items-center gap-2 rounded-md border px-2.5 py-1.5', critical ? 'border-pink/40 bg-pink/10' : 'border-sun/30 bg-sun/[0.07]')}>
        <span className={clsx('h-1.5 w-1.5 rounded-full animate-pulseDot', critical ? 'bg-pink' : 'bg-sun')} />
        <Countdown deadline={bounty.deadline} className="text-lg" />
      </div>
      <div className="min-w-0">
        <h3 className="truncate text-[15px] font-medium">
          <Link to={paths.bounty(bounty.id)} className="after:absolute after:inset-0 after:content-['']">
            {bounty.title}
          </Link>
        </h3>
        <p className="tnum mt-0.5 text-xs text-mute">
          {bounty.category} · {bounty.places} {bounty.places === 1 ? 'place' : 'places'} · {bounty.entryCount} {bounty.entryCount === 1 ? 'entry' : 'entries'}
        </p>
      </div>
      <div className="flex items-center justify-between gap-6 md:justify-end">
        <EscrowChip bounty={bounty} />
        <Prize amount={bounty.prize} size="md" />
      </div>
    </article>
  )
}

/** Biggest Pools: a ranked board. The bar is the pool relative to the largest one listed. */
export function RankRow({ bounty, rank, max }: { bounty: Bounty; rank: number; max: number }) {
  const Icon = colorway(bounty.category).icon
  const pct = Math.max(4, Math.round((bounty.prize / max) * 100))
  return (
    <li className="row-hover relative grid grid-cols-[1.75rem_1fr_auto] items-center gap-x-3 border-b border-edge px-4 py-3 last:border-b-0 sm:grid-cols-[2rem_1fr_9rem_auto] sm:gap-x-5">
      <span className={clsx('fig tnum text-base', rank === 1 ? 'text-lime' : 'text-mute')}>{rank}</span>
      <div className="min-w-0">
        <h3 className="truncate text-[15px] font-medium">
          <Link to={paths.bounty(bounty.id)} className="after:absolute after:inset-0 after:content-['']">
            {bounty.title}
          </Link>
        </h3>
        <p className="tnum mt-0.5 flex items-center gap-1.5 text-xs text-mute">
          <Icon size={12} />
          {bounty.category} · {bounty.places} {bounty.places === 1 ? 'place' : 'places'} · {bounty.entryCount} {bounty.entryCount === 1 ? 'entry' : 'entries'}
        </p>
      </div>
      <div className="hidden sm:block" aria-hidden>
        <div className="h-1 overflow-hidden rounded-full bg-white/10">
          <div className={clsx('h-full rounded-full', rank === 1 ? 'bg-lime' : 'bg-white/40')} style={{ width: `${pct}%` }} />
        </div>
        <div className="tnum mt-1 text-[11px] text-mute">{usd(Math.round(bounty.prize / bounty.places))} avg per place</div>
      </div>
      <div className="flex flex-col items-end gap-0.5">
        <Prize amount={bounty.prize} size="md" />
        <EscrowChip bounty={bounty} />
      </div>
    </li>
  )
}
