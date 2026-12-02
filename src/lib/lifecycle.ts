import type { Bounty } from './types'

/** The four visible stages of a bounty, plus the two ways a pool can come back to the host. */
export type Phase = 'open' | 'closing' | 'judging' | 'completed' | 'refunded' | 'cancelled'

export const CLOSING_WINDOW_MS = 24 * 3_600_000

export function phaseOf(b: Pick<Bounty, 'status' | 'deadline'>, now: number): Phase {
  if (b.status === 'finalized') return 'completed'
  if (b.status === 'refunded') return 'refunded'
  if (b.status === 'cancelled') return 'cancelled'
  if (b.deadline <= now) return 'judging'
  if (b.deadline - now <= CLOSING_WINDOW_MS) return 'closing'
  return 'open'
}

/** Entries can still be submitted. */
export const acceptsEntries = (p: Phase) => p === 'open' || p === 'closing'

/** Listed as live in the Open Now grids. */
export const isLive = acceptsEntries

export const PHASE_COPY: Record<Phase, { label: string; cls: string; dot?: boolean }> = {
  open: { label: 'Open', cls: 'bg-lime text-ink' },
  closing: { label: 'Closing Soon', cls: 'bg-tangerine text-ink', dot: true },
  judging: { label: 'Judging', cls: 'bg-sun text-ink' },
  completed: { label: 'Completed', cls: 'bg-white text-ink' },
  refunded: { label: 'Refunded', cls: 'bg-white/15 text-white' },
  cancelled: { label: 'Cancelled', cls: 'bg-white/15 text-white' },
}

export const STAGES: { id: 'open' | 'closing' | 'judging' | 'completed'; label: string; hint: string }[] = [
  { id: 'open', label: 'Open', hint: 'Entries are being accepted' },
  { id: 'closing', label: 'Closing Soon', hint: 'Final 24 hours' },
  { id: 'judging', label: 'Judging', hint: 'Entries locked, host scoring' },
  { id: 'completed', label: 'Completed', hint: 'Results final, pool paid out' },
]
