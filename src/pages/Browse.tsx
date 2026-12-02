import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, Search, SearchX } from 'lucide-react'
import clsx from 'clsx'
import { BountyCard, BountyCardSkeleton } from '@/components/BountyCard'
import { Page } from '@/components/Layout'
import { Button, EmptyState, inputCls } from '@/components/ui'
import { useAppData } from '@/hooks/appDataContext'
import { useNow } from '@/hooks/data'
import { colorway } from '@/lib/categories'
import { phaseOf, type Phase } from '@/lib/lifecycle'
import { navigate, parseRoute, paths, usePath } from '@/lib/router'
import { CATEGORIES, type Category } from '@/lib/types'

type Sort = 'newest' | 'ending' | 'prize' | 'entries'
type Show = 'open' | 'closing' | 'judging' | 'completed' | 'all'

const SORTS: { id: Sort; label: string }[] = [
  { id: 'newest', label: 'Newest' },
  { id: 'ending', label: 'Ending soon' },
  { id: 'prize', label: 'Biggest pool' },
  { id: 'entries', label: 'Most entries' },
]

const TABS: { id: Show; label: string }[] = [
  { id: 'open', label: 'Open' },
  { id: 'closing', label: 'Closing Soon' },
  { id: 'judging', label: 'Judging' },
  { id: 'completed', label: 'Completed' },
  { id: 'all', label: 'All' },
]

const matches = (show: Show, p: Phase) =>
  show === 'all' ||
  (show === 'open' && (p === 'open' || p === 'closing')) ||
  (show === 'closing' && p === 'closing') ||
  (show === 'judging' && p === 'judging') ||
  (show === 'completed' && (p === 'completed' || p === 'refunded' || p === 'cancelled'))

export default function Browse() {
  const { bounties, isLoading } = useAppData()
  const route = parseRoute(usePath())
  const initial = route.query.get('sort') as Sort | null
  const [sort, setSort] = useState<Sort>(SORTS.some((s) => s.id === initial) ? (initial as Sort) : 'newest')
  const [cat, setCat] = useState<Category | 'All'>('All')
  const [show, setShow] = useState<Show>('open')
  const [q, setQ] = useState('')
  const now = useNow()

  const counts = useMemo(() => {
    const c: Record<Show, number> = { open: 0, closing: 0, judging: 0, completed: 0, all: bounties.length }
    for (const b of bounties) {
      const p = phaseOf(b, now)
      for (const t of TABS) if (t.id !== 'all' && matches(t.id, p)) c[t.id] += 1
    }
    return c
  }, [bounties, now])

  const list = useMemo(() => {
    const term = q.trim().toLowerCase()
    const filtered = bounties.filter((b) => {
      if (!matches(show, phaseOf(b, now))) return false
      if (cat !== 'All' && b.category !== cat) return false
      if (term && !`${b.title} ${b.brief} ${b.hostLabel} ${b.tags.join(' ')}`.toLowerCase().includes(term)) return false
      return true
    })
    const n = (id: string) => Number(id.replace(/\D/g, ''))
    return filtered.sort((a, b) => {
      if (sort === 'ending') return show === 'completed' || show === 'judging' ? b.deadline - a.deadline : a.deadline - b.deadline
      if (sort === 'prize') return b.prize - a.prize
      if (sort === 'entries') return b.entryCount - a.entryCount
      return Number(b.source === 'chain') - Number(a.source === 'chain') || n(b.id) - n(a.id)
    })
  }, [bounties, cat, q, show, sort, now])

  const reset = () => {
    setQ('')
    setCat('All')
    setShow('all')
  }

  return (
    <Page>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl font-bold uppercase sm:text-6xl">Browse bounties</h1>
          <p className="mt-2 max-w-lg text-mute">Filter by stage and category. Each card shows the pool, paid places, entries so far and the time left.</p>
        </div>
        <Button icon={Plus} variant="pink" onClick={() => navigate(paths.create)} className="self-start sm:self-auto">
          Create a Bounty
        </Button>
      </div>

      <div className="mb-6 space-y-3 rounded-3xl border border-white/10 bg-white/[0.03] p-4">
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-mute" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tasks, hosts and tags" aria-label="Search bounties" className={clsx(inputCls, 'pl-11')} />
        </div>

        <div className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1" role="tablist" aria-label="Bounty stage">
          {TABS.map((t) => {
            const active = show === t.id
            return (
              <button
                key={t.id}
                role="tab"
                aria-selected={active}
                onClick={() => setShow(t.id)}
                className={clsx('relative min-h-[44px] shrink-0 rounded-full px-4 text-sm font-bold transition-colors', active ? 'text-ink' : 'text-white/75 hover:text-white')}
              >
                {active ? <motion.span layoutId="browse-tab" className="absolute inset-0 rounded-full bg-lime" transition={{ type: 'spring', stiffness: 420, damping: 32 }} /> : null}
                <span className="relative flex items-center gap-1.5">
                  {t.label}
                  <span className={clsx('tnum rounded-full px-1.5 text-[11px]', active ? 'bg-ink/15' : 'bg-white/10')}>{counts[t.id]}</span>
                </span>
              </button>
            )
          })}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="no-scrollbar flex gap-2 overflow-x-auto">
            {(['All', ...CATEGORIES] as const).map((c) => {
              const active = cat === c
              return (
                <button
                  key={c}
                  onClick={() => setCat(c)}
                  aria-pressed={active}
                  className={clsx('min-h-[40px] shrink-0 rounded-full px-4 text-sm font-bold transition active:scale-95', active ? 'text-ink' : 'bg-white/5 text-white/80 hover:bg-white/10')}
                  style={active ? { background: c === 'All' ? '#C6FF3D' : colorway(c).chip } : undefined}
                >
                  {c}
                </button>
              )
            })}
          </div>
          <label className="flex shrink-0 items-center gap-2 text-sm text-mute">
            Sort
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="min-h-[44px] rounded-xl border border-white/10 bg-ink px-3 font-bold text-white">
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <BountyCardSkeleton key={i} />
          ))}
        </div>
      ) : list.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No bounty matches those filters"
          body="Switch the stage or category, clear the search, or post the brief yourself."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" onClick={reset}>Clear filters</Button>
              <Button icon={Plus} onClick={() => navigate(paths.create)}>Create a bounty</Button>
            </div>
          }
        />
      ) : (
        <>
          <p className="mb-4 text-sm text-mute"><b className="text-white">{list.length}</b> {list.length === 1 ? 'bounty' : 'bounties'}</p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((b, i) => (
              <BountyCard key={b.id} bounty={b} index={i} />
            ))}
          </div>
        </>
      )}
    </Page>
  )
}
