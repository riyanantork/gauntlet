import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getAbiItem, erc20Abi } from 'viem'
import { useAccount, usePublicClient, useReadContract } from 'wagmi'
import { formatUsdc } from '@/onchain-money'
import { SAMPLE_BOUNTIES, SAMPLE_BY_ID } from '@/data/sample'
import {
  CHAIN_ID,
  ESCROW_ADDRESS,
  USDC_ADDRESS,
  escrowAbi,
  mapBounty,
  mapEntry,
  type RawBounty,
  type RawEntry,
} from '@/lib/escrow'
import type { Bounty, Entry, EntryContent, PayoutRecord } from '@/lib/types'

/** One shared 1s clock so every countdown on screen moves together. */
const listeners = new Set<() => void>()
let clock = Date.now()
let timer: ReturnType<typeof setInterval> | undefined

function subscribeClock(cb: () => void) {
  listeners.add(cb)
  clock = Date.now()
  timer ??= setInterval(() => {
    clock = Date.now()
    listeners.forEach((l) => l())
  }, 1000)
  return () => {
    listeners.delete(cb)
    if (listeners.size === 0 && timer) {
      clearInterval(timer)
      timer = undefined
    }
  }
}

export function useNow(): number {
  return useSyncExternalStore(subscribeClock, () => clock, () => clock)
}

export function useCountUp(target: number, ms = 900): number {
  const [v, setV] = useState(0)
  useEffect(() => {
    const raf = { id: 0 }
    const start = performance.now()
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / ms)
      const eased = 1 - Math.pow(1 - p, 3)
      setV(target * eased)
      if (p < 1) raf.id = requestAnimationFrame(tick)
    }
    raf.id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.id)
  }, [target, ms])
  return v
}

export function useChainClient() {
  return usePublicClient({ chainId: CHAIN_ID })
}

/** All onchain bounties, newest first. */
export function useChainBounties() {
  const client = useChainClient()
  return useQuery({
    queryKey: ['chain-bounties'],
    enabled: !!client,
    refetchInterval: 12_000,
    queryFn: async (): Promise<Bounty[]> => {
      const count = Number(
        await client!.readContract({ address: ESCROW_ADDRESS, abi: escrowAbi, functionName: 'bountyCount' }),
      )
      if (count === 0) return []
      const fromId = Math.max(1, count - 99)
      const raw = (await client!.readContract({
        address: ESCROW_ADDRESS,
        abi: escrowAbi,
        functionName: 'getBounties',
        args: [BigInt(fromId), BigInt(count - fromId + 1)],
      })) as readonly RawBounty[]
      return raw.map((r, i) => mapBounty(fromId + i, r)).reverse()
    },
  })
}

export function useFeeBps() {
  const { data } = useReadContract({
    address: ESCROW_ADDRESS,
    abi: escrowAbi,
    functionName: 'feeBps',
    chainId: CHAIN_ID,
    query: { refetchInterval: 60_000 },
  })
  return typeof data === 'number' ? data : 0
}

function subscribePreview(cb: () => void) {
  window.addEventListener('gauntlet:preview', cb)
  return () => window.removeEventListener('gauntlet:preview', cb)
}
let previewVersion = 0
const previewSnapshot = () => previewVersion

/** Bumps whenever a local entry is saved so counts and lists refresh together. */
export function usePreviewVersion(): number {
  return useSyncExternalStore(subscribePreview, previewSnapshot, previewSnapshot)
}

/** Onchain bounties first (they are the real ones), then the featured set. */
export function useBounties() {
  const q = useChainBounties()
  const version = usePreviewVersion()
  const bounties = useMemo(() => {
    const featured = SAMPLE_BOUNTIES.map((b) => {
      const extra = loadPreview(b.id).length
      return extra > 0 ? { ...b, entryCount: b.entryCount + extra } : b
    })
    return [...(q.data ?? []), ...featured]
    // version changes whenever a local entry is saved
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.data, version])
  return { bounties, isLoading: q.isLoading, isError: q.isError, refetch: q.refetch, chainCount: q.data?.length ?? 0 }
}

export function useBounty(id: string | undefined) {
  const client = useChainClient()
  const sample = id ? SAMPLE_BY_ID.get(id) : undefined
  const numeric = id && /^\d+$/.test(id) ? Number(id) : undefined
  const q = useQuery({
    queryKey: ['chain-bounty', id],
    enabled: !!client && numeric !== undefined && numeric > 0,
    refetchInterval: 8_000,
    queryFn: async (): Promise<Bounty | null> => {
      try {
        const raw = (await client!.readContract({
          address: ESCROW_ADDRESS,
          abi: escrowAbi,
          functionName: 'getBounty',
          args: [BigInt(numeric!)],
        }))
        return mapBounty(numeric!, raw)
      } catch {
        return null
      }
    },
  })
  const bounty = sample ?? q.data ?? undefined
  return { bounty, isLoading: !sample && q.isLoading, notFound: !sample && !q.isLoading && !q.data, refetch: q.refetch }
}

/** The transaction that funded a bounty: the BountyCreated log in the block it was created. Sample bounties have none. */
export function useFundingTx(bounty: Pick<Bounty, 'id' | 'source' | 'createdBlock'> | undefined) {
  const client = useChainClient()
  const block = bounty?.source === 'chain' ? bounty.createdBlock : undefined
  const q = useQuery({
    queryKey: ['funding-tx', bounty?.id, block],
    enabled: !!client && block !== undefined,
    staleTime: Infinity,
    queryFn: async (): Promise<string | null> => {
      const logs = await client!.getLogs({
        address: ESCROW_ADDRESS,
        event: getAbiItem({ abi: escrowAbi, name: 'BountyCreated' }),
        args: { id: BigInt(bounty!.id) },
        fromBlock: BigInt(block!),
        toBlock: BigInt(block!),
      })
      return logs[0]?.transactionHash ?? null
    },
  })
  return q.data ?? null
}

const PREVIEW_KEY = (id: string) => `gauntlet.preview.${id}`

export function loadPreview(id: string): Entry[] {
  try {
    return JSON.parse(localStorage.getItem(PREVIEW_KEY(id)) ?? '[]') as Entry[]
  } catch {
    return []
  }
}

export function savePreview(id: string, entry: Entry) {
  const rest = loadPreview(id).filter((e) => e.maker.toLowerCase() !== entry.maker.toLowerCase())
  localStorage.setItem(PREVIEW_KEY(id), JSON.stringify([...rest, entry]))
  previewVersion += 1
  window.dispatchEvent(new Event('gauntlet:preview'))
}

export function newPreviewEntry(id: string, maker: string, content: EntryContent): Entry {
  const existing = loadPreview(id)
  return {
    id: 1000 + existing.length + 1,
    maker,
    makerLabel: maker.length > 12 ? `${maker.slice(0, 6)}…${maker.slice(-4)}` : maker,
    submittedAt: Date.now(),
    score: null,
    disqualified: false,
    content,
    isPreview: true,
  }
}

export function useEntries(bounty: Bounty | undefined) {
  const client = useChainClient()
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const h = () => setTick((t) => t + 1)
    window.addEventListener('gauntlet:preview', h)
    return () => window.removeEventListener('gauntlet:preview', h)
  }, [])
  const isChain = bounty?.source === 'chain'
  const q = useQuery({
    queryKey: ['entries', bounty?.id],
    enabled: !!client && isChain,
    refetchInterval: 8_000,
    queryFn: async (): Promise<Entry[]> => {
      const raw = (await client!.readContract({
        address: ESCROW_ADDRESS,
        abi: escrowAbi,
        functionName: 'getEntries',
        args: [BigInt(bounty!.id)],
      })) as readonly RawEntry[]
      return raw.map((r, i) => mapEntry(i, r))
    },
  })
  const preview = useMemo(
    () => (bounty?.source === 'sample' ? loadPreview(bounty.id) : []),
    // tick changes whenever a preview entry is saved
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bounty?.id, bounty?.source, tick],
  )
  const entries = useMemo(() => {
    if (!bounty) return []
    if (bounty.source === 'sample') return [...(bounty.entries ?? []), ...preview]
    return q.data ?? []
  }, [bounty, q.data, preview])
  return { entries, isLoading: isChain && q.isLoading, refetch: q.refetch }
}

export function usePayouts(bounty: Bounty | undefined) {
  const client = useChainClient()
  const isChain = bounty?.source === 'chain'
  const finalized = bounty?.status === 'finalized' || bounty?.status === 'refunded'
  const q = useQuery({
    queryKey: ['payouts', bounty?.id, bounty?.settledBlock],
    enabled: !!client && isChain && finalized,
    queryFn: async (): Promise<PayoutRecord[]> => {
      const rows = (await client!.readContract({
        address: ESCROW_ADDRESS,
        abi: escrowAbi,
        functionName: 'getPayouts',
        args: [BigInt(bounty!.id)],
      })) as readonly { entryId: bigint; maker: `0x${string}`; amount: bigint }[]
      let txHash: string | undefined
      if (bounty!.settledBlock) {
        try {
          const logs = await client!.getLogs({
            address: ESCROW_ADDRESS,
            event: getAbiItem({ abi: escrowAbi, name: 'BountyFinalized' }),
            args: { bountyId: BigInt(bounty!.id) },
            fromBlock: BigInt(bounty!.settledBlock),
            toBlock: BigInt(bounty!.settledBlock),
          })
          txHash = logs[0]?.transactionHash
        } catch {
          txHash = undefined
        }
      }
      return rows.map((r, i) => ({
        rank: i + 1,
        maker: r.maker,
        makerLabel: `${r.maker.slice(0, 6)}…${r.maker.slice(-4)}`,
        entryId: Number(r.entryId),
        amount: Number(formatUsdc(r.amount)),
        txHash,
      }))
    },
  })
  if (!bounty) return { payouts: [] as PayoutRecord[], isLoading: false }
  if (bounty.source === 'sample') return { payouts: bounty.payouts ?? [], isLoading: false }
  return { payouts: q.data ?? [], isLoading: q.isLoading }
}

/** Entries and payouts for every onchain bounty, shared by home, profile and results. */
export function useChainDetails(bounties: Bounty[]) {
  const client = useChainClient()
  const chain = bounties.filter((b) => b.source === 'chain')
  const key = chain.map((b) => `${b.id}:${b.entryCount}:${b.status}`).join('|')
  const q = useQuery({
    queryKey: ['chain-details', key],
    enabled: !!client && chain.length > 0,
    refetchInterval: 20_000,
    queryFn: async () => {
      const entries: Record<string, Entry[]> = {}
      const payouts: Record<string, PayoutRecord[]> = {}
      await Promise.all(
        chain.map(async (b) => {
          if (b.entryCount > 0) {
            const raw = (await client!.readContract({
              address: ESCROW_ADDRESS,
              abi: escrowAbi,
              functionName: 'getEntries',
              args: [BigInt(b.id)],
            })) as readonly RawEntry[]
            entries[b.id] = raw.map((r, i) => mapEntry(i, r))
          }
          if (b.status === 'finalized') {
            const rows = (await client!.readContract({
              address: ESCROW_ADDRESS,
              abi: escrowAbi,
              functionName: 'getPayouts',
              args: [BigInt(b.id)],
            })) as readonly { entryId: bigint; maker: `0x${string}`; amount: bigint }[]
            payouts[b.id] = rows.map((r, i) => ({
              rank: i + 1,
              maker: r.maker,
              makerLabel: `${r.maker.slice(0, 6)}…${r.maker.slice(-4)}`,
              entryId: Number(r.entryId),
              amount: Number(formatUsdc(r.amount)),
            }))
          }
        }),
      )
      return { entries, payouts }
    },
  })
  return { entries: q.data?.entries ?? {}, payouts: q.data?.payouts ?? {}, isLoading: q.isLoading && chain.length > 0 }
}

export function useUsdcBalance() {
  const { address } = useAccount()
  const qc = useQueryClient()
  const q = useReadContract({
    address: USDC_ADDRESS,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    chainId: CHAIN_ID,
    query: { enabled: !!address, refetchInterval: 10_000 },
  })
  const raw = q.data
  return {
    raw,
    value: raw === undefined ? undefined : Number(formatUsdc(raw)),
    isLoading: q.isLoading && !!address,
    refresh: () => {
      void q.refetch()
      void qc.invalidateQueries({ queryKey: ['chain-bounties'] })
    },
  }
}
