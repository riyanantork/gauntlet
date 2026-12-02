import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { Check, ChevronDown, Copy, ExternalLink, LogOut, User } from 'lucide-react'
import { TokenUSDC } from '@web3icons/react'
import { toast } from 'sonner'
import { useAccount, useConnect, useDisconnect, useSwitchChain, type Connector } from 'wagmi'
import { useUsdcBalance } from '@/hooks/data'
import { WalletContext, useWallet } from '@/hooks/walletContext'
import { addrUrl, CHAIN_ID, isRejection } from '@/lib/escrow'
import { shortAddr, usd } from '@/lib/format'
import { Link, paths } from '@/lib/router'
import { Avatar, Button, Modal, Spinner } from './ui'
import { useEffect, useRef } from 'react'

interface Option {
  id: string
  name: string
    install?: string
  match: (c: Connector) => boolean
}

const OPTIONS: Option[] = [
  { id: 'metamask', name: 'MetaMask', install: 'https://metamask.io/download/', match: (c) => /metamask/i.test(c.name) || c.id === 'io.metamask' },
  { id: 'coinbase', name: 'Coinbase Wallet', match: (c) => c.id === 'coinbaseWalletSDK' || /coinbase/i.test(c.name) },
  { id: 'rabby', name: 'Rabby', install: 'https://rabby.io/', match: (c) => /rabby/i.test(c.name) },
  { id: 'browser', name: 'Browser wallet', match: (c) => c.id === 'injected' },
]

function WalletModal({ open, reason, onClose }: { open: boolean; reason?: string; onClose: () => void }) {
  const { connectors, connectAsync, isPending } = useConnect()
  const [busy, setBusy] = useState<string | null>(null)

  const rows = useMemo(() => {
    const used = new Set<string>()
    const known = OPTIONS.map((o) => {
      const c = connectors.find((x) => o.match(x) && !used.has(x.uid))
      if (c) used.add(c.uid)
      return { option: o, connector: c }
    })
    const extras = connectors
      .filter((c) => !used.has(c.uid) && c.id !== 'injected')
      .map((c) => ({
        option: { id: c.uid, name: c.name, match: () => true } as Option,
        connector: c,
      }))
    return [...known, ...extras]
  }, [connectors])

  const connect = async (option: Option, connector?: Connector) => {
    if (!connector) {
      if (option.install) window.open(option.install, '_blank', 'noopener,noreferrer')
      else toast.info(`${option.name} is not available in this browser.`)
      return
    }
    setBusy(option.id)
    try {
      await connectAsync({ connector, chainId: CHAIN_ID })
      toast.success('Wallet connected.')
      onClose()
    } catch (e) {
      if (!isRejection(e)) toast.error(`Could not connect ${option.name}. Try again.`)
    } finally {
      setBusy(null)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Connect wallet">
      {reason ? <p className="mb-3 text-sm text-mute">{reason}</p> : null}
      <div className="space-y-2">
        {rows.map(({ option, connector }) => (
          <button
            key={option.id}
            onClick={() => void connect(option, connector)}
            disabled={isPending && busy !== option.id}
            className="btn flex min-h-[52px] w-full items-center gap-3 rounded-lg border border-edge px-3 py-2 text-left hover:border-white/25 hover:bg-white/[0.04] disabled:opacity-50"
          >
            {connector?.icon ? (
              <img src={connector.icon} alt="" className="h-7 w-7 rounded-md" />
            ) : (
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-sm font-medium">{option.name[0]}</span>
            )}
            <span className="min-w-0 flex-1 text-sm font-medium">{option.name}</span>
            {busy === option.id ? (
              <Spinner />
            ) : connector ? (
              <span className="text-xs text-lime">Detected</span>
            ) : option.install ? (
              <span className="flex items-center gap-1 text-xs text-mute">
                Install <ExternalLink size={11} />
              </span>
            ) : null}
          </button>
        ))}
      </div>
    </Modal>
  )
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const { address, isConnected } = useAccount()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState<string | undefined>()

  const openConnect = useCallback((r?: string) => {
    setReason(r)
    setOpen(true)
  }, [])
  const ensureConnected = useCallback(
    (r?: string) => {
      if (isConnected) return true
      openConnect(r)
      return false
    },
    [isConnected, openConnect],
  )
  const value = useMemo(() => ({ address, isConnected, ensureConnected, openConnect }), [address, isConnected, ensureConnected, openConnect])
  return (
    <WalletContext.Provider value={value}>
      {children}
      <WalletModal open={open && !isConnected} reason={reason} onClose={() => setOpen(false)} />
    </WalletContext.Provider>
  )
}

export function WalletButton() {
  const { address, isConnected, openConnect } = useWallet()
  const { chainId } = useAccount()
  const { disconnect } = useDisconnect()
  const { switchChain, isPending: switching } = useSwitchChain()
  const bal = useUsdcBalance()
  const [menu, setMenu] = useState(false)
  const [copied, setCopied] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menu) return
    const h = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setMenu(false)
    }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [menu])

  if (!isConnected || !address) {
    return (
      <Button size="sm" variant="outline" onClick={() => openConnect()}>
        Connect wallet
      </Button>
    )
  }
  if (chainId !== CHAIN_ID) {
    return (
      <Button size="sm" variant="danger" loading={switching} onClick={() => switchChain({ chainId: CHAIN_ID })}>
        Switch to Arc Testnet
      </Button>
    )
  }
  return (
    <div className="relative flex items-center gap-2" ref={ref}>
      <div className="hidden items-center gap-1.5 rounded-lg border border-edge px-2.5 py-1.5 text-[13px] sm:flex" title="USDC balance on Arc Testnet">
        <TokenUSDC variant="branded" size={16} />
        <span className="tnum">{bal.value === undefined ? '—' : usd(bal.value, { cents: true })}</span>
      </div>
      <button
        onClick={() => setMenu((m) => !m)}
        className="btn flex min-h-[44px] items-center gap-2 rounded-lg border border-edge px-2 py-1 text-[13px] hover:bg-white/[0.05] sm:min-h-[36px]"
        aria-haspopup="menu"
        aria-expanded={menu}
      >
        <Avatar seed={address} label={address.slice(2)} size={22} />
        <span className="tnum">{shortAddr(address)}</span>
        <ChevronDown size={14} className="text-mute" />
      </button>
      {menu ? (
        <div role="menu" className="absolute right-0 top-11 z-50 w-56 overflow-hidden rounded-xl border border-edge bg-panel p-1">
          <div className="flex items-center justify-between px-3 py-2 text-sm sm:hidden">
            <span className="text-mute">USDC balance</span>
            <b className="tnum">{bal.value === undefined ? '—' : usd(bal.value, { cents: true })}</b>
          </div>
          <Link to={paths.profile(address)} onClick={() => setMenu(false)} className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 text-sm hover:bg-white/[0.06]">
            <User size={16} /> My profile
          </Link>
          <button
            onClick={() => {
              void navigator.clipboard.writeText(address)
              setCopied(true)
              toast.success('Address copied')
              setTimeout(() => setCopied(false), 1500)
            }}
            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-3 text-sm hover:bg-white/[0.06]"
          >
            {copied ? <Check size={16} className="text-lime" /> : <Copy size={16} />} Copy address
          </button>
          <a href={addrUrl(address)} target="_blank" rel="noopener noreferrer" className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 text-sm hover:bg-white/[0.06]">
            <ExternalLink size={16} /> View on explorer
          </a>
          <button
            onClick={() => {
              disconnect()
              setMenu(false)
              toast('Wallet disconnected')
            }}
            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-3 text-sm text-pink hover:bg-white/[0.06]"
          >
            <LogOut size={16} /> Disconnect
          </button>
        </div>
      ) : null}
    </div>
  )
}
