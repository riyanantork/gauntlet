import { useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { erc20Abi, parseEventLogs, type Hash } from 'viem'
import { useAccount, useSwitchChain, useWriteContract } from 'wagmi'
import { CHAIN_ID, ESCROW_ADDRESS, USDC_ADDRESS, escrowAbi } from '@/lib/escrow'
import { useChainClient } from './data'

export function useEscrow() {
  const { address, chainId } = useAccount()
  const { writeContractAsync } = useWriteContract()
  const { switchChainAsync } = useSwitchChain()
  const client = useChainClient()
  const qc = useQueryClient()

  const ready = useCallback(async () => {
    if (!client) throw new Error('network')
    if (chainId !== CHAIN_ID) await switchChainAsync({ chainId: CHAIN_ID })
  }, [client, chainId, switchChainAsync])

  const settle = useCallback(
    async (hash: Hash) => {
      const receipt = await client!.waitForTransactionReceipt({ hash })
      if (receipt.status !== 'success') throw new Error('reverted')
      void qc.invalidateQueries()
      return receipt
    },
    [client, qc],
  )

  const allowance = useCallback(async (): Promise<bigint> => {
    if (!client || !address) return 0n
    return client.readContract({
      address: USDC_ADDRESS,
      abi: erc20Abi,
      functionName: 'allowance',
      args: [address, ESCROW_ADDRESS],
    })
  }, [client, address])

  const approve = useCallback(
    async (amount: bigint) => {
      await ready()
      const hash = await writeContractAsync({
        address: USDC_ADDRESS,
        abi: erc20Abi,
        functionName: 'approve',
        args: [ESCROW_ADDRESS, amount],
        chainId: CHAIN_ID,
      })
      await settle(hash)
      return hash
    },
    [ready, writeContractAsync, settle],
  )

  const createBounty = useCallback(
    async (metadata: string, prize: bigint, payoutBps: number[], deadlineSec: number) => {
      await ready()
      const hash = await writeContractAsync({
        address: ESCROW_ADDRESS,
        abi: escrowAbi,
        functionName: 'createBounty',
        args: [metadata, prize, payoutBps, BigInt(deadlineSec)],
        chainId: CHAIN_ID,
      })
      const receipt = await settle(hash)
      const logs = parseEventLogs({ abi: escrowAbi, logs: receipt.logs, eventName: 'BountyCreated' })
      const id = logs[0]?.args.id
      return { hash, id: id !== undefined ? String(id) : undefined }
    },
    [ready, writeContractAsync, settle],
  )

  const submitEntry = useCallback(
    async (bountyId: string, content: string, update: boolean) => {
      await ready()
      const hash = await writeContractAsync(
        update
          ? { address: ESCROW_ADDRESS, abi: escrowAbi, functionName: 'updateEntry', args: [BigInt(bountyId), content], chainId: CHAIN_ID }
          : { address: ESCROW_ADDRESS, abi: escrowAbi, functionName: 'submitEntry', args: [BigInt(bountyId), content], chainId: CHAIN_ID },
      )
      await settle(hash)
      return hash
    },
    [ready, writeContractAsync, settle],
  )

  const scoreEntries = useCallback(
    async (bountyId: string, entryIds: number[], scores: number[]) => {
      await ready()
      const hash = await writeContractAsync({
        address: ESCROW_ADDRESS,
        abi: escrowAbi,
        functionName: 'scoreEntries',
        args: [BigInt(bountyId), entryIds.map(BigInt), scores],
        chainId: CHAIN_ID,
      })
      await settle(hash)
      return hash
    },
    [ready, writeContractAsync, settle],
  )

  const disqualify = useCallback(
    async (bountyId: string, entryId: number) => {
      await ready()
      const hash = await writeContractAsync({
        address: ESCROW_ADDRESS,
        abi: escrowAbi,
        functionName: 'disqualifyEntry',
        args: [BigInt(bountyId), BigInt(entryId)],
        chainId: CHAIN_ID,
      })
      await settle(hash)
      return hash
    },
    [ready, writeContractAsync, settle],
  )

  const finalize = useCallback(
    async (bountyId: string, ranked: number[]) => {
      await ready()
      const hash = await writeContractAsync({
        address: ESCROW_ADDRESS,
        abi: escrowAbi,
        functionName: 'finalize',
        args: [BigInt(bountyId), ranked.map(BigInt)],
        chainId: CHAIN_ID,
      })
      await settle(hash)
      return hash
    },
    [ready, writeContractAsync, settle],
  )

  const settleExpired = useCallback(
    async (bountyId: string) => {
      await ready()
      const hash = await writeContractAsync({
        address: ESCROW_ADDRESS,
        abi: escrowAbi,
        functionName: 'settleExpired',
        args: [BigInt(bountyId)],
        chainId: CHAIN_ID,
      })
      await settle(hash)
      return hash
    },
    [ready, writeContractAsync, settle],
  )

  const cancel = useCallback(
    async (bountyId: string) => {
      await ready()
      const hash = await writeContractAsync({
        address: ESCROW_ADDRESS,
        abi: escrowAbi,
        functionName: 'cancelBounty',
        args: [BigInt(bountyId)],
        chainId: CHAIN_ID,
      })
      await settle(hash)
      return hash
    },
    [ready, writeContractAsync, settle],
  )

  return { allowance, approve, createBounty, submitEntry, scoreEntries, disqualify, finalize, settleExpired, cancel }
}
