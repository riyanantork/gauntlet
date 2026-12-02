import { useMemo } from 'react'
import { rankEntries } from '@/lib/escrow'
import type { Bounty, Category, Entry, PayoutRecord } from '@/lib/types'
import { loadPreview, useBounties, useChainDetails, usePreviewVersion } from './data'

export interface WinEvent {
  key: string
  maker: string
  makerLabel: string
  amount: number
  bountyId: string
  title: string
  category: Category
  rank: number
  at: number
}

/** Platform totals. Derived only from bounties stored in the escrow contract, never from the featured set. */
export interface Stats {
  hosted: number
  escrowed: number
  paidOut: number
  completed: number
  makersPaid: number
}

export interface ProfileData {
  id: string
  isWallet: boolean
  label: string
  hosted: Bounty[]
  entered: { bounty: Bounty; entry: Entry; rank: number | null; won: PayoutRecord | null }[]
  wins: { bounty: Bounty; payout: PayoutRecord }[]
  earned: number
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

export function useApp() {
  const { bounties, isLoading, isError, refetch, chainCount } = useBounties()
  const details = useChainDetails(bounties)
  const version = usePreviewVersion()

  return useMemo(() => {
    const entriesOf = (b: Bounty): Entry[] => (b.source === 'sample' ? [...(b.entries ?? []), ...loadPreview(b.id)] : (details.entries[b.id] ?? []))
    const payoutsOf = (b: Bounty): PayoutRecord[] => (b.source === 'sample' ? (b.payouts ?? []) : (details.payouts[b.id] ?? []))

    const finalized = bounties.filter((b) => b.status === 'finalized').sort((a, b) => b.deadline - a.deadline)
    const wins: WinEvent[] = []
    for (const b of finalized) {
      for (const p of payoutsOf(b)) {
        wins.push({
          key: `${b.id}-${p.rank}`,
          maker: p.maker,
          makerLabel: p.makerLabel,
          amount: p.amount,
          bountyId: b.id,
          title: b.title,
          category: b.category,
          rank: p.rank,
          at: b.deadline,
        })
      }
    }
    const chainBounties = bounties.filter((b) => b.source === 'chain')
    const chainIds = new Set(chainBounties.map((b) => b.id))
    const chainWins = wins.filter((w) => chainIds.has(w.bountyId))
    const stats: Stats = {
      hosted: chainBounties.length,
      escrowed: chainBounties.filter((b) => b.status === 'open' || b.status === 'judging').reduce((sum, b) => sum + b.prize, 0),
      paidOut: chainWins.reduce((sum, w) => sum + w.amount, 0),
      completed: chainBounties.filter((b) => b.status === 'finalized').length,
      makersPaid: new Set(chainWins.map((w) => w.maker.toLowerCase())).size,
    }

    const profile = (id: string): ProfileData => {
      const isWallet = id.startsWith('0x')
      const label = isWallet ? `${id.slice(0, 6)}…${id.slice(-4)}` : id
      const hosted = bounties.filter((b) => same(b.host, id) || same(b.hostLabel, id))
      const entered: ProfileData['entered'] = []
      const winRows: ProfileData['wins'] = []
      for (const b of bounties) {
        const entry = entriesOf(b).find((e) => same(e.maker, id))
        if (!entry) continue
        const ranked = rankEntries([...entriesOf(b)])
        const idx = ranked.findIndex((e) => e.id === entry.id)
        const payout = payoutsOf(b).find((p) => same(p.maker, id)) ?? null
        entered.push({ bounty: b, entry, rank: idx >= 0 ? idx + 1 : null, won: payout })
        if (payout) winRows.push({ bounty: b, payout })
      }
      entered.sort((a, b) => b.entry.submittedAt - a.entry.submittedAt)
      return {
        id,
        isWallet,
        label,
        hosted,
        entered,
        wins: winRows,
        earned: winRows.reduce((s, w) => s + w.payout.amount, 0),
      }
    }

    return {
      bounties,
      isLoading,
      isError,
      refetch,
      chainCount,
      finalized,
      wins,
      stats,
      entriesOf,
      payoutsOf,
      profile,
    }
    // version changes whenever a local entry is saved
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bounties, details.entries, details.payouts, isLoading, isError, refetch, chainCount, version])
}

export type AppData = ReturnType<typeof useApp>
