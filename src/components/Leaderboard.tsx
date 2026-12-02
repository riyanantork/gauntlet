import { useState } from 'react'
import { motion } from 'framer-motion'
import { Medal } from 'lucide-react'
import clsx from 'clsx'
import { payoutAmounts, rankEntries } from '@/lib/escrow'
import { scoreText, usd } from '@/lib/format'
import type { Bounty, Entry, PayoutRecord } from '@/lib/types'
import { MakerLink } from './bits'
import { EmptyState } from './ui'

const MEDALS = ['#FFD23F', '#D5D9E4', '#E39A5A']

export function Leaderboard({
  bounty,
  entries,
  payouts,
  me,
  finalized,
}: {
  bounty: Bounty
  entries: Entry[]
  payouts: PayoutRecord[]
  me?: string
  finalized: boolean
}) {
  const [all, setAll] = useState(false)
  const ranked = rankEntries([...entries])
  const scored = ranked.filter((e) => e.score !== null || finalized)
  const amounts = payoutAmounts(bounty.prize, bounty.payoutBps)

  if (scored.length === 0)
    return (
      <EmptyState
        icon={Medal}
        title="No scores yet"
        body={entries.length > 0 ? 'Entries are in. The leaderboard fills in as the host publishes scores.' : 'No entries to rank yet. Each one appears here when submitted and moves as the host posts scores.'}
      />
    )
  const shown = all ? scored : scored.slice(0, 10)
  return (
    <div>
      <ol className="space-y-2">
        {shown.map((e, i) => {
          const paid = payouts.find((p) => p.entryId === e.id)
          const prize = finalized ? paid?.amount : i < bounty.places ? amounts[i] : undefined
          const isMe = !!me && e.maker.toLowerCase() === me.toLowerCase()
          return (
            <motion.li
              key={e.id}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 24, delay: Math.min(i, 8) * 0.04 }}
              className={clsx(
                'flex items-center gap-3 rounded-2xl border px-3.5 py-3 transition',
                i === 0 ? 'border-sun/40 bg-sun/[0.07]' : 'border-white/10 bg-white/[0.03]',
                isMe && 'ring-2 ring-lime/60',
              )}
            >
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold"
                style={{ background: MEDALS[i] ?? '#2A2640', color: i < 3 ? '#0A0910' : '#fff' }}
              >
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <MakerLink id={e.maker} label={e.makerLabel} size={26} />
              </div>
              {prize !== undefined ? (
                <span className={clsx('score-num text-sm', finalized ? 'text-lime' : 'text-white/60')} title={finalized ? 'Paid' : 'Prize if it ended now'}>
                  {usd(prize)}
                </span>
              ) : null}
              <span className="score-num w-14 text-right text-2xl">{scoreText(e.score ?? 0)}</span>
            </motion.li>
          )
        })}
      </ol>
      {scored.length > 10 ? (
        <button onClick={() => setAll((a) => !a)} className="mt-3 min-h-[44px] w-full rounded-2xl bg-white/5 text-sm font-bold hover:bg-white/10">
          {all ? 'Show top 10' : `Show all ${scored.length}`}
        </button>
      ) : null}
    </div>
  )
}
