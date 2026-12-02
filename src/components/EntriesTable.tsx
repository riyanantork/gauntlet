import { Fragment, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import clsx from 'clsx'
import { payoutAmounts, rankEntries } from '@/lib/escrow'
import { scoreText, timeAgo, usd } from '@/lib/format'
import type { Bounty, Entry, PayoutRecord } from '@/lib/types'
import { MakerLink } from './bits'
import { EntryBody, StateChip, entryState } from './EntryCard'

const INITIAL = 20

/** Leaderboard and complete entry list in one table: rank, maker, status, score and prize for every entry. */
export function EntriesTable({
  bounty,
  entries,
  payouts,
  me,
  finalized,
  judging,
}: {
  bounty: Bounty
  entries: Entry[]
  payouts: PayoutRecord[]
  me?: string
  finalized: boolean
  judging: boolean
}) {
  const [open, setOpen] = useState<string | null>(null)
  const [all, setAll] = useState(false)
  const active = rankEntries(entries.filter((e) => !e.disqualified))
  const removed = entries.filter((e) => e.disqualified)
  const rows = [...active, ...removed]
  const amounts = payoutAmounts(bounty.prize, bounty.payoutBps)
  const shown = all ? rows : rows.slice(0, INITIAL)

  return (
    <div className="overflow-hidden rounded-xl border border-edge bg-panel">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-edge text-left text-xs text-mute">
            <th className="w-10 py-2 pl-4 font-normal">#</th>
            <th className="py-2 font-normal">Maker</th>
            <th className="hidden py-2 font-normal md:table-cell">Submitted</th>
            <th className="hidden py-2 font-normal sm:table-cell">Status</th>
            <th className="py-2 text-right font-normal">Score</th>
            <th className="hidden py-2 pr-2 text-right font-normal sm:table-cell">Prize</th>
            <th className="w-9" />
          </tr>
        </thead>
        <tbody>
          {shown.map((e, i) => {
            const key = `${e.id}-${e.maker}`
            const paid = payouts.find((p) => p.entryId === e.id)
            const rankIdx = e.disqualified ? -1 : i
            const ranked = rankIdx >= 0 && (e.score !== null || finalized)
            const prize = finalized ? paid?.amount : ranked && rankIdx < bounty.places ? amounts[rankIdx] : undefined
            const state = entryState(e, { finalized, won: !!paid, judging })
            const mine = !!me && e.maker.toLowerCase() === me.toLowerCase()
            const isOpen = open === key
            return (
              <Fragment key={key}>
                <tr
                  className={clsx('row-hover cursor-pointer border-b border-edge/60', e.disqualified && 'opacity-55', mine && 'bg-lime/[0.04]')}
                  onClick={() => setOpen(isOpen ? null : key)}
                >
                  <td className="tnum py-2.5 pl-4 text-mute">{ranked ? rankIdx + 1 : '–'}</td>
                  <td className="max-w-0 py-2.5 pr-2">
                    <div className="flex min-w-0 items-center gap-2" onClick={(ev) => ev.stopPropagation()}>
                      <MakerLink id={e.maker} label={e.makerLabel} size={22} />
                      {mine ? <span className="text-xs text-lime">You</span> : null}
                    </div>
                    <div className="mt-1 sm:hidden"><StateChip state={state} /></div>
                  </td>
                  <td className="tnum hidden py-2.5 text-mute md:table-cell">{timeAgo(e.submittedAt)}</td>
                  <td className="hidden py-2.5 sm:table-cell"><StateChip state={state} /></td>
                  <td className="fig tnum py-2.5 text-right text-base">{scoreText(e.score)}</td>
                  <td className={clsx('fig tnum hidden py-2.5 pr-2 text-right text-sm sm:table-cell', finalized && prize ? 'text-lime' : 'text-mute')}>{prize !== undefined ? usd(prize) : '–'}</td>
                  <td className="pr-3 text-right">
                    <button aria-expanded={isOpen} aria-label={isOpen ? 'Hide entry' : 'Show entry'} className="flex h-9 w-9 items-center justify-center text-mute" onClick={(ev) => { ev.stopPropagation(); setOpen(isOpen ? null : key) }}>
                      <ChevronRight size={15} className={clsx('transition-transform duration-150', isOpen && 'rotate-90')} />
                    </button>
                  </td>
                </tr>
                {isOpen ? (
                  <tr className="border-b border-edge/60 bg-black/20">
                    <td colSpan={7} className="px-4 py-3">
                      {e.disqualified ? <p className="mb-2 text-xs text-pink">Removed by the host before the deadline.</p> : null}
                      <EntryBody entry={e} />
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            )
          })}
        </tbody>
      </table>
      {rows.length > INITIAL ? (
        <button onClick={() => setAll((a) => !a)} className="btn min-h-[44px] w-full border-t border-edge text-[13px] text-mute hover:text-white">
          {all ? 'Show fewer' : `Show all ${rows.length}`}
        </button>
      ) : null}
    </div>
  )
}
