import { createContext, useContext } from 'react'

export interface WalletCtx {
  address: `0x${string}` | undefined
  isConnected: boolean
  /** Returns true when connected; otherwise opens the connect modal and returns false. */
  ensureConnected: (reason?: string) => boolean
  openConnect: (reason?: string) => void
}

export const WalletContext = createContext<WalletCtx | null>(null)

export function useWallet(): WalletCtx {
  const v = useContext(WalletContext)
  if (!v) throw new Error('useWallet must be used inside WalletProvider')
  return v
}
