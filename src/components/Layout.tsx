import type { ReactNode } from 'react'
import { ExternalLink, Plus, Trophy } from 'lucide-react'
import clsx from 'clsx'
import { Link, paths, usePath } from '@/lib/router'
import { addrUrl, ESCROW_ADDRESS } from '@/lib/escrow'
import { useFeeBps } from '@/hooks/data'
import { WalletButton } from './wallet'

export const APP_NAME = 'Gauntlet'

function Logo() {
  return (
    <Link to={paths.home} className="flex items-center gap-2.5" aria-label={`${APP_NAME} home`}>
      <span className="flex h-10 w-10 -rotate-6 items-center justify-center rounded-xl bg-lime text-ink shadow-[0_4px_0_0_rgba(0,0,0,0.45)]">
        <Trophy size={22} strokeWidth={2.6} />
      </span>
      <span className="font-display text-2xl font-bold uppercase tracking-tight">{APP_NAME}</span>
    </Link>
  )
}

const NAV = [
  { label: 'Browse', to: paths.browse, match: (p: string) => p.startsWith('/bounties') || p.startsWith('/bounty') },
  { label: 'Results', to: paths.results, match: (p: string) => p.startsWith('/results') },
  { label: 'How it works', to: paths.howItWorks, match: (p: string) => p.startsWith('/how-it-works') },
]

export function Header() {
  const path = usePath()
  const here = path.split('?')[0]
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-ink/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {NAV.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                className={clsx('rounded-full px-4 py-2 text-sm font-bold transition', n.match(here) ? 'bg-white/10 text-white' : 'text-mute hover:text-white')}
              >
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to={paths.create}
            className="chunky hidden min-h-[40px] items-center gap-1.5 rounded-xl bg-pink px-4 font-display text-sm font-bold text-white sm:inline-flex"
          >
            <Plus size={16} strokeWidth={3} /> Create a Bounty
          </Link>
          <WalletButton />
        </div>
      </div>
      <nav className="no-scrollbar flex gap-2 overflow-x-auto border-t border-white/5 px-4 py-2 md:hidden" aria-label="Main mobile">
        {[{ label: 'Home', to: paths.home, match: (p: string) => p === '/' }, ...NAV, { label: 'Create', to: paths.create, match: (p: string) => p.startsWith('/create') }].map((n) => (
          <Link
            key={n.to}
            to={n.to}
            className={clsx(
              'inline-flex min-h-[40px] shrink-0 items-center rounded-full px-4 text-sm font-bold',
              n.match(here) ? 'bg-lime text-ink' : 'bg-white/5 text-white/80',
            )}
          >
            {n.label}
          </Link>
        ))}
      </nav>
    </header>
  )
}

export function Footer() {
  const fee = useFeeBps()
  return (
    <footer className="mt-24 border-t border-white/10 bg-panel/60">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-mute">Open bounty competitions paid in USDC on Arc Testnet. Prize pools sit in an escrow contract until results are published.</p>
        </div>
        <div className="text-sm">
          <h4 className="mb-2 font-display font-bold">Explore</h4>
          <ul className="space-y-1 text-mute [&_a]:inline-flex [&_a]:min-h-[36px] [&_a]:items-center">
            <li><Link to={paths.browse} className="hover:text-white">Browse bounties</Link></li>
            <li><Link to={paths.create} className="hover:text-white">Create a bounty</Link></li>
            <li><Link to={paths.results} className="hover:text-white">Results archive</Link></li>
            <li><Link to={paths.howItWorks} className="hover:text-white">How it works</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <h4 className="mb-2 font-display font-bold">The numbers behind a pool</h4>
          <p className="text-mute">
            Platform fee: <b className="text-white">{(fee / 100).toFixed(fee % 100 ? 2 : 0)}%</b> of the prize pool, shown before you fund. Every amount is USDC on Arc Testnet.
          </p>
          <a href={addrUrl(ESCROW_ADDRESS)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 font-bold text-lime hover:underline">
            Read the escrow contract <ExternalLink size={13} />
          </a>
        </div>
      </div>
    </footer>
  )
}

export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return <main className={clsx('mx-auto w-full max-w-7xl px-4 pb-8 pt-8 sm:px-6', className)}>{children}</main>
}
