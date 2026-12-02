import { ArrowRight } from 'lucide-react'
import { useNow } from '@/hooks/data'
import { colorway } from '@/lib/categories'
import { fmtDate } from '@/lib/format'
import { acceptsEntries, phaseOf } from '@/lib/lifecycle'
import { Link, paths } from '@/lib/router'
import type { Bounty } from '@/lib/types'
import { Countdown, EscrowChip, PhasePill, Prize } from './bits'
import { Skeleton } from './ui'

/** The one card anatomy: category and status, title, prize and time, escrow and action. */
export function BountyCard({ bounty }: { bounty: Bounty; index?: number }) {
  const now = useNow()
  const phase = phaseOf(bounty, now)
  const Icon = colorway(bounty.category).icon
  const live = acceptsEntries(phase)
  const action = live ? 'Enter' : phase === 'completed' ? 'Results' : 'View'
  return (
    <article className="group relative flex h-full flex-col rounded-xl border border-edge bg-panel p-4 transition-colors duration-150 hover:border-white/25">
      <div className="flex items-center justify-between gap-3 text-xs text-mute">
        <span className="inline-flex items-center gap-1.5">
          <Icon size={13} />
          {bounty.category}
        </span>
        <PhasePill phase={phase} />
      </div>
      <h3 className="mt-3 line-clamp-2 min-h-[2.75rem] break-words text-[15px] font-medium leading-snug tracking-normal">
        <Link to={paths.bounty(bounty.id)} className="after:absolute after:inset-0 after:content-['']">
          {bounty.title}
        </Link>
      </h3>
      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <div className="t-label">Prize pool</div>
          <Prize amount={bounty.prize} size="lg" />
        </div>
        <div className="text-right">
          <div className="t-label">{live ? 'Closes in' : phase === 'judging' ? 'Entries locked' : 'Ended'}</div>
          {live ? <Countdown deadline={bounty.deadline} className="text-sm" /> : <span className="fig text-sm text-white/80">{fmtDate(bounty.deadline).split(',')[0]}</span>}
        </div>
      </div>
      <div className="tnum mt-3 text-xs text-mute">
        {bounty.places} {bounty.places === 1 ? 'place' : 'places'} · {bounty.entryCount} {bounty.entryCount === 1 ? 'entry' : 'entries'}
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-edge pt-3">
        <EscrowChip bounty={bounty} />
        <span className="inline-flex items-center gap-1 text-[13px] font-medium text-white/80 transition-colors group-hover:text-lime">
          {action}
          <ArrowRight size={13} />
        </span>
      </div>
    </article>
  )
}

export function BountyCardSkeleton() {
  return (
    <div className="rounded-xl border border-edge bg-panel p-4">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-4 h-4 w-4/5" />
      <Skeleton className="mt-2 h-4 w-3/5" />
      <div className="mt-5 flex justify-between">
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-8 w-28" />
      </div>
      <Skeleton className="mt-4 h-3 w-32" />
    </div>
  )
}
