import type { ReactNode } from 'react'
import clsx from 'clsx'
import { Link, paths, usePath } from '@/lib/router'
import { addrUrl, ESCROW_ADDRESS } from '@/lib/escrow'
import { useFeeBps } from '@/hooks/data'
import { WalletButton } from './wallet'
import { Button } from './ui'
import { navigate } from '@/lib/router'

export const APP_NAME = 'Gauntlet'

function Logo() {
  return (
    <Link to={paths.home} className="flex items-center gap-2" aria-label={`${APP_NAME} home`}>
      <span className="h-2.5 w-2.5 rounded-[3px] bg-lime" />
      <span className="font-display text-[17px] font-semibold tracking-tight">{APP_NAME}</span>
    </Link>
  )
}

const NAV = [
  { label: 'Bounties', to: paths.browse, match: (p: string) => p.startsWith('/bounties') || p.startsWith('/bounty') },
  { label: 'Results', to: paths.results, match: (p: string) => p.startsWith('/results') },
  { label: 'How it works', to: paths.howItWorks, match: (p: string) => p.startsWith('/how-it-works') },
]

export function Header() {
  const here = usePath().split('?')[0]
  return (
    <header className="sticky top-0 z-40 border-b border-edge bg-ink/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-7">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {NAV.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                className={clsx('rounded-md px-3 py-1.5 text-sm transition-colors', n.match(here) ? 'bg-white/[0.07] text-white' : 'text-mute hover:text-white')}
              >
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={() => navigate(paths.create)} className="hidden sm:inline-flex">
            Create bounty
          </Button>
          <WalletButton />
        </div>
      </div>
      <nav className="no-scrollbar flex gap-1 overflow-x-auto border-t border-edge px-3 md:hidden" aria-label="Main mobile">
        {[...NAV, { label: 'Create', to: paths.create, match: (p: string) => p.startsWith('/create') }].map((n) => (
          <Link
            key={n.to}
            to={n.to}
            className={clsx(
              'inline-flex min-h-[44px] shrink-0 items-center border-b-2 px-3 text-sm',
              n.match(here) ? 'border-lime text-white' : 'border-transparent text-mute',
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
    <footer className="mt-20 border-t border-edge">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-6 text-xs text-mute sm:px-6">
        <span>
          {APP_NAME} · Arc Testnet · {fee / 100}% fee
        </span>
        <a href={addrUrl(ESCROW_ADDRESS)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[32px] items-center hover:text-white">
          Escrow contract
        </a>
      </div>
    </footer>
  )
}

export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return <main className={clsx('mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10', className)}>{children}</main>
}
