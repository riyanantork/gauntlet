import { BaseError, ContractFunctionRevertedError, UserRejectedRequestError } from 'viem'
import { buildAddressExplorerUrl, buildTxExplorerUrl, getUsdc } from '@/onchain-facts'
import { formatUsdc } from '@/onchain-money'
import { escrowAbi } from './escrowAbi'
import type { Bounty, BountyMetadata, BountyStatus, Category, Entry, EntryContent } from './types'
import { CATEGORIES } from './types'
import { shortAddr } from './format'

export const CHAIN_ID = 5042002
export const ESCROW_ADDRESS = import.meta.env.VITE_ESCROW_ADDRESS as `0x${string}`
export const USDC_ADDRESS = getUsdc(CHAIN_ID)!.address as `0x${string}`
export { escrowAbi }

/** Platform fee in basis points as read from the contract; 0 at launch. */
export const FALLBACK_FEE_BPS = 0
export const MIN_PRIZE = 1
export const MAX_PLACES = 10
export const MAX_METADATA_BYTES = 6000
export const MAX_ENTRY_BYTES = 2500
export const MIN_DURATION_MS = 5 * 60_000
export const MAX_DURATION_MS = 90 * 86_400_000
export const JUDGING_GRACE_MS = 14 * 86_400_000

/** Default payout splits (basis points) for 1 to 10 paid places. Each sums to 10,000. */
export const SPLITS: Record<number, number[]> = {
  1: [10000],
  2: [6500, 3500],
  3: [5000, 3000, 2000],
  4: [4000, 2800, 1900, 1300],
  5: [3500, 2500, 1800, 1200, 1000],
  6: [3000, 2200, 1700, 1200, 1000, 900],
  7: [2800, 2000, 1500, 1200, 1000, 800, 700],
  8: [2500, 1900, 1500, 1200, 1000, 800, 600, 500],
  9: [2300, 1700, 1400, 1100, 900, 800, 700, 600, 500],
  10: [2200, 1600, 1300, 1000, 900, 800, 700, 600, 500, 400],
}

const enc = new TextEncoder()
export const byteLength = (s: string) => enc.encode(s).length

export function encodeMetadata(m: BountyMetadata): string {
  return JSON.stringify(m)
}

export function decodeMetadata(raw: string): BountyMetadata {
  try {
    const m = JSON.parse(raw) as Partial<BountyMetadata>
    const category = CATEGORIES.includes(m.category as Category) ? (m.category as Category) : 'Coding'
    return {
      v: 1,
      title: String(m.title ?? 'Untitled bounty'),
      category,
      brief: String(m.brief ?? ''),
      judgingMethod: String(m.judgingMethod ?? 'Host scores every entry'),
      criteria: Array.isArray(m.criteria) ? m.criteria.map(String) : [],
      tags: Array.isArray(m.tags) ? m.tags.map(String) : [],
    }
  } catch {
    return { v: 1, title: 'Untitled bounty', category: 'Coding', brief: raw, judgingMethod: 'Host scores every entry', criteria: [], tags: [] }
  }
}

export function encodeEntry(c: EntryContent): string {
  return JSON.stringify(c)
}

export function decodeEntry(raw: string): EntryContent {
  try {
    const c = JSON.parse(raw) as Partial<EntryContent>
    return {
      links: Array.isArray(c.links) ? c.links.filter((l) => l && typeof l.url === 'string') : [],
      files: Array.isArray(c.files) ? c.files : [],
      note: String(c.note ?? ''),
    }
  } catch {
    return { links: [], files: [], note: raw }
  }
}

export interface RawBounty {
  host: `0x${string}`
  deadline: bigint
  createdBlock: bigint
  settledBlock: bigint
  prize: bigint
  fee: bigint
  places: number
  status: number
  entryCount: number
  activeEntryCount: number
  metadata: string
  payoutBps: readonly number[]
}

export interface RawEntry {
  maker: `0x${string}`
  submittedAt: bigint
  score: number
  scored: boolean
  disqualified: boolean
  content: string
}

const STATUS_BY_INDEX: BountyStatus[] = ['open', 'finalized', 'refunded', 'cancelled']

export function mapBounty(id: number, raw: RawBounty, now = Date.now()): Bounty {
  const meta = decodeMetadata(raw.metadata)
  const deadline = Number(raw.deadline) * 1000
  let status = STATUS_BY_INDEX[raw.status] ?? 'open'
  if (status === 'open' && deadline <= now) status = 'judging'
  return {
    id: String(id),
    source: 'chain',
    title: meta.title,
    category: meta.category,
    brief: meta.brief,
    judgingMethod: meta.judgingMethod,
    criteria: meta.criteria,
    tags: meta.tags,
    host: raw.host,
    hostLabel: shortAddr(raw.host),
    prize: Number(formatUsdc(raw.prize)),
    fee: Number(formatUsdc(raw.fee)),
    places: raw.places,
    payoutBps: [...raw.payoutBps],
    deadline,
    createdAt: 0,
    entryCount: raw.activeEntryCount,
    status,
    settledBlock: Number(raw.settledBlock) || undefined,
    createdBlock: Number(raw.createdBlock) || undefined,
  }
}

export function mapEntry(index: number, raw: RawEntry): Entry {
  return {
    id: index + 1,
    maker: raw.maker,
    makerLabel: shortAddr(raw.maker),
    submittedAt: Number(raw.submittedAt) * 1000,
    score: raw.scored ? raw.score : null,
    disqualified: raw.disqualified,
    content: decodeEntry(raw.content),
  }
}

/** Ranking used by the contract: score desc, ties by lower entry id, disqualified excluded. */
export function rankEntries(entries: Entry[]): Entry[] {
  return entries
    .filter((e) => !e.disqualified)
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || a.id - b.id)
}

/**
 * Share of each place in dollars, computed in whole cents so the table always adds up to the pool.
 * Prizes are whole dollars and every split is a whole percent, so each share is an exact number of cents.
 */
export function payoutAmounts(prize: number, bps: number[]): number[] {
  const cents = Math.round(prize * 100)
  const shares = bps.map((b) => Math.floor((cents * b) / 10000))
  const drift = cents - shares.reduce((s, x) => s + x, 0)
  if (drift > 0 && shares.length > 0) shares[0] += drift
  return shares.map((c) => c / 100)
}

const ERROR_COPY: Record<string, string> = {
  PrizeTooSmall: 'The prize pool needs to be at least $1.',
  InvalidDeadline: 'Pick a deadline between 5 minutes and 90 days from now.',
  InvalidPayoutBps: 'That payout split is not valid. Try a different number of places.',
  InvalidPlaces: 'Choose between 1 and 10 paid places.',
  InvalidMetadata: 'The bounty details are too long. Shorten the brief and try again.',
  InvalidContent: 'Your entry is empty or too long. Trim the note or links and try again.',
  BountyNotOpen: 'This bounty is no longer open.',
  NotHost: 'Only the host of this bounty can do that.',
  HostCannotEnter: 'Hosts cannot enter their own bounty.',
  DeadlinePassed: 'The deadline has passed.',
  DeadlineNotReached: 'This bounty has not reached its deadline yet.',
  GraceNotElapsed: 'The host still has time to publish results.',
  AlreadyEntered: 'You already have an entry here. Edit it instead.',
  NoEntry: 'You have not entered this bounty yet.',
  EntryLimitReached: 'This bounty has reached its entry limit.',
  EntryIsDisqualified: 'That entry was removed by the host.',
  InvalidScore: 'Scores must be between 0 and 100.',
  InvalidRanking: 'The ranking does not match the scores. Refresh and try again.',
  HigherScoreOmitted: 'A higher scoring entry is missing from the ranking.',
  HasEntries: 'A bounty with active entries cannot be cancelled. Remove them first.',
  EnforcedPause: 'New bounties and entries are paused for now. Try again soon.',
  NothingToClaim: 'There is nothing to claim right now.',
}

export function isRejection(e: unknown): boolean {
  if (e instanceof BaseError) {
    return !!e.walk((x) => x instanceof UserRejectedRequestError) || /user rejected|user denied/i.test(e.message)
  }
  return /user rejected|user denied/i.test(String((e as Error)?.message ?? ''))
}

export function friendlyError(e: unknown): string {
  if (e instanceof BaseError) {
    const revert = e.walk((x) => x instanceof ContractFunctionRevertedError)
    if (revert instanceof ContractFunctionRevertedError) {
      const name = revert.data?.errorName
      if (name && ERROR_COPY[name]) return ERROR_COPY[name]
    }
    const msg = e.message.toLowerCase()
    if (msg.includes('insufficient funds') || msg.includes('exceeds balance') || msg.includes('transfer amount exceeds'))
      return 'Your wallet does not have enough USDC for this. Use Get test USDC in the sidebar, then retry.'
    if (msg.includes('network') || msg.includes('timeout') || msg.includes('fetch'))
      return 'Network hiccup. Check your connection and try again.'
  }
  return 'That did not go through. Nothing was charged. Please try again.'
}

export const txUrl = (hash: string) => buildTxExplorerUrl(CHAIN_ID, hash)
export const addrUrl = (addr: string) => buildAddressExplorerUrl(CHAIN_ID, addr)
