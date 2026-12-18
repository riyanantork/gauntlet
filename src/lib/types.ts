export const CATEGORIES = ['Games', 'Design', 'Writing', 'Data', 'Coding'] as const
export type Category = (typeof CATEGORIES)[number]

export type BountyStatus = 'open' | 'judging' | 'finalized' | 'refunded' | 'cancelled'

export interface EntryContent {
  links: { label?: string; url: string }[]
  files: { name: string; size: number; sha256: string }[]
  note: string
}

export interface Entry {
  id: number
  /** wallet address (0x...) for onchain entries, @handle for showcase entries */
  maker: string
  makerLabel: string
  submittedAt: number
  /** 0 to 1000 (shown as 0 to 100.0). null while unscored */
  score: number | null
  disqualified: boolean
  content: EntryContent
  /** a local preview entry saved in this browser for a showcase bounty */
  isPreview?: boolean
}

export interface PayoutRecord {
  rank: number
  maker: string
  makerLabel: string
  amount: number
  entryId: number
  txHash?: string
}

export interface Bounty {
  id: string
  source: 'sample' | 'chain'
  title: string
  category: Category
  brief: string
  judgingMethod: string
  criteria: string[]
  tags: string[]
  host: string
  hostLabel: string
  /** USDC prize pool, whole dollars with decimals */
  prize: number
  fee: number
  places: number
  payoutBps: number[]
  deadline: number
  createdAt: number
  entryCount: number
  status: BountyStatus
  settledBlock?: number
  createdBlock?: number
  /** showcase results carry their payouts inline; onchain ones are fetched */
  payouts?: PayoutRecord[]
  /** showcase entries ship inline; onchain ones are fetched */
  entries?: Entry[]
}

export interface BountyMetadata {
  v: 1
  title: string
  category: Category
  brief: string
  judgingMethod: string
  criteria: string[]
  tags: string[]
}

export const JUDGING_METHODS = [
  { id: 'host', label: 'Host scores every entry', hint: 'You review each entry and publish a score from 0 to 100.' },
  { id: 'rubric', label: 'Scored against a rubric', hint: 'Entries earn points for each criterion you list below.' },
  { id: 'benchmark', label: 'Measured against a benchmark', hint: 'Entries are run against a fixed test and scored by result.' },
] as const
