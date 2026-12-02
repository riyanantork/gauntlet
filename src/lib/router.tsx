import { useSyncExternalStore, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from 'react'

const NAV_EVENT = 'gauntlet:navigate'

function subscribe(cb: () => void) {
  window.addEventListener('popstate', cb)
  window.addEventListener(NAV_EVENT, cb)
  return () => {
    window.removeEventListener('popstate', cb)
    window.removeEventListener(NAV_EVENT, cb)
  }
}

const snapshot = () => window.location.pathname + window.location.search

export function usePath(): string {
  return useSyncExternalStore(subscribe, snapshot, () => '/')
}

export function navigate(to: string, opts: { replace?: boolean } = {}) {
  if (to === snapshot()) {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  if (opts.replace) window.history.replaceState({}, '', to)
  else window.history.pushState({}, '', to)
  window.dispatchEvent(new Event(NAV_EVENT))
  window.scrollTo({ top: 0 })
}

interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string
  children: ReactNode
}

export function Link({ to, children, onClick, ...rest }: LinkProps) {
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e)
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    navigate(to)
  }
  return (
    <a href={to} onClick={handle} {...rest}>
      {children}
    </a>
  )
}

export interface Route {
  name: 'home' | 'browse' | 'bounty' | 'submit' | 'create' | 'profile' | 'results' | 'how' | 'notfound'
  id?: string
  query: URLSearchParams
}

export function parseRoute(path: string): Route {
  const [pathname, search = ''] = path.split('?')
  const query = new URLSearchParams(search)
  const parts = pathname.split('/').filter(Boolean).map(decodeURIComponent)
  if (parts.length === 0) return { name: 'home', query }
  if (parts[0] === 'bounties') return { name: 'browse', query }
  if (parts[0] === 'bounty' && parts[1] && parts[2] === 'submit') return { name: 'submit', id: parts[1], query }
  if (parts[0] === 'bounty' && parts[1]) return { name: 'bounty', id: parts[1], query }
  if (parts[0] === 'create') return { name: 'create', query }
  if (parts[0] === 'profile' && parts[1]) return { name: 'profile', id: parts[1], query }
  if (parts[0] === 'results') return { name: 'results', query }
  if (parts[0] === 'how-it-works') return { name: 'how', query }
  return { name: 'notfound', query }
}

export const paths = {
  home: '/',
  browse: '/bounties',
  create: '/create',
  results: '/results',
  howItWorks: '/how-it-works',
  bounty: (id: string) => `/bounty/${encodeURIComponent(id)}`,
  submit: (id: string) => `/bounty/${encodeURIComponent(id)}/submit`,
  profile: (id: string) => `/profile/${encodeURIComponent(id)}`,
}
