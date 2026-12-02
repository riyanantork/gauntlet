import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { Check, ChevronDown, Copy, ExternalLink, LogOut, User, Wallet } from 'lucide-react'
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
  blurb: string
  color: string
  install?: string
  match: (c: Connector) => boolean
}

const OPTIONS: Option[] = [
  { id: 'metamask', name: 'MetaMask', blurb: 'Popular browser extension', color: '#F6851B', install: 'https://metamask.io/download/', match: (c) => /metamask/i.test(c.name) || c.id === 'io.metamask' },
  { id: 'coinbase', name: 'Coinbase Wallet', blurb: 'Extension or mobile app', color: '#0052FF', match: (c) => c.id === 'coinbaseWalletSDK' || /coinbase/i.test(c.name) },
  { id: 'rabby', name: 'Rabby', blurb: 'Multi-chain extension', color: '#8697FF', install: 'https://rabby.io/', match: (c) => /rabby/i.test(c.name) },
  { id: 'browser', name: 'Browser wallet', blurb: 'Any wallet installed in this browser', color: '#C6FF3D', match: (c) => c.id === 'injected' },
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
        option: { id: c.uid, name: c.name, blurb: 'Detected in your browser', color: '#7C5CFF', match: () => true } as Option,
        connector: c,
      }))
    return [...known, ...extras]
  }, [connectors])

  const connect = async (option: Option, connector?: Connector) => {
    if (!connector) {
      if (option.install) window.open(option.install, '_blank', 'noopener,noreferrer')
      else toast.info(`${option.name} is not available in this browser yet.`)
      return
    }
    setBusy(option.id)
    try {
      await connectAsync({ connector, chainId: CHAIN_ID })
      toast.success('Wallet connected. Good luck out there.')
      onClose()
    } catch (e) {
      if (!isRejection(e)) toast.error(`Could not connect ${option.name}. Check the wallet and try again.`)
    } finally {
      setBusy(null)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Connect your wallet">
      <p className="mb-4 text-sm text-mute">{reason ?? 'Connect a wallet to host bounties, enter competitions and collect your winnings.'}</p>
      <div className="space-y-2">
        {rows.map(({ option, connector }) => (
          <button
            key={option.id}
            onClick={() => void connect(option, connector)}
            disabled={isPending && busy !== option.id}
            className="flex w-full min-h-[60px] items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left transition hover:border-lime/50 hover:bg-white/[0.07] disabled:opacity-50"
          >
            {connector?.icon ? (
              <img src={connector.icon} alt="" className="h-9 w-9 rounded-xl" />
            ) : (
              <span className="flex h-9 w-9 items-center justify-center rounded-xl font-display font-bold text-ink" style={{ background: option.color }}>
                {option.name[0]}
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block font-display font-bold leading-tight">{option.name}</span>
              <span className="block text-xs text-mute">{option.blurb}</span>
            </span>
            {busy === option.id ? (
              <Spinner />
            ) : connector ? (
              <span className="rounded-full bg-lime/15 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-lime">Ready</span>
            ) : option.install ? (
              <span className="flex items-center gap-1 text-xs font-bold text-mute">
                Get <ExternalLink size={12} />
              </span>
            ) : null}
          </button>
        ))}
      </div>
      <p className="mt-4 text-xs text-mute">
        Gauntlet runs on Arc Testnet. Need test USDC? Use Get test USDC in the Arc Studio sidebar.
      </p>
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
      <Button size="sm" icon={Wallet} onClick={() => openConnect()}>
        Connect
      </Button>
    )
  }
  if (chainId !== CHAIN_ID) {
    return (
      <Button size="sm" variant="pink" loading={switching} onClick={() => switchChain({ chainId: CHAIN_ID })}>
        Switch to Arc Testnet
      </Button>
    )
  }
  return (
    <div className="relative flex items-center gap-2" ref={ref}>
      <div className="hidden items-center gap-1.5 rounded-full bg-white/5 py-1.5 pl-2 pr-3 text-sm font-bold sm:flex" title="Your USDC balance on Arc Testnet">
        <TokenUSDC variant="branded" size={20} />
        <span className="tnum">{bal.value === undefined ? '—' : usd(bal.value, { cents: true })}</span>
      </div>
      <button
        onClick={() => setMenu((m) => !m)}
        className="flex min-h-[40px] items-center gap-2 rounded-full border border-white/10 bg-white/5 py-1 pl-1 pr-3 text-sm font-bold hover:bg-white/10"
        aria-haspopup="menu"
        aria-expanded={menu}
      >
        <Avatar seed={address} label={address.slice(2)} size={30} />
        <span className="tnum">{shortAddr(address)}</span>
        <ChevronDown size={14} className="text-mute" />
      </button>
      {menu ? (
        <div role="menu" className="absolute right-0 top-12 z-50 w-60 overflow-hidden rounded-2xl border border-white/10 bg-panel p-1.5 shadow-2xl">
          <div className="flex items-center justify-between px-3 py-2 text-sm sm:hidden">
            <span className="text-mute">USDC balance</span>
            <b className="tnum">{bal.value === undefined ? '—' : usd(bal.value, { cents: true })}</b>
          </div>
          <Link to={paths.profile(address)} onClick={() => setMenu(false)} className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 text-sm font-bold hover:bg-white/5">
            <User size={16} /> My profile
          </Link>
          <button
            onClick={() => {
              void navigator.clipboard.writeText(address)
              setCopied(true)
              toast.success('Address copied')
              setTimeout(() => setCopied(false), 1500)
            }}
            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-sm font-bold hover:bg-white/5"
          >
            {copied ? <Check size={16} className="text-lime" /> : <Copy size={16} />} Copy address
          </button>
          <a href={addrUrl(address)} target="_blank" rel="noopener noreferrer" className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 text-sm font-bold hover:bg-white/5">
            <ExternalLink size={16} /> View on explorer
          </a>
          <button
            onClick={() => {
              disconnect()
              setMenu(false)
              toast('Wallet disconnected')
            }}
            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-sm font-bold text-pink hover:bg-white/5"
          >
            <LogOut size={16} /> Disconnect
          </button>
        </div>
      ) : null}
    </div>
  )
}
