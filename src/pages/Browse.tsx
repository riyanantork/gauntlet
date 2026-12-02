import { useEffect, useMemo, useState } from 'react'
import clsx from 'clsx'
import { Search, X } from 'lucide-react'
import { BountyCard, BountyCardSkeleton } from '@/components/BountyCard'
import { Page } from '@/components/Layout'
import { Button, EmptyState, inputCls } from '@/components/ui'
import { useAppData } from '@/hooks/appDataContext'
import { useNow } from '@/hooks/data'
import { phaseOf, type Phase } from '@/lib/lifecycle'
import { navigate, paths } from '@/lib/router'
import { CATEGORIES, type Bounty } from '@/lib/types'

const STAGES = [
  ['all', 'All'],
  ['open', 'Open'],
  ['closing', 'Closing soon'],
  ['judging', 'Judging'],
  ['completed', 'Completed'],
] as const
type Stage = (typeof STAGES)[number][0]

const SORTS = [
  ['newest', 'Newest'],
  ['prize', 'Prize, high to low'],
  ['prize-asc', 'Prize, low to high'],
  ['deadline', 'Deadline, soonest'],
  ['deadline-desc', 'Deadline, latest'],
  ['entries', 'Entries, most'],
  ['entries-asc', 'Entries, fewest'],
] as const
type Sort = (typeof SORTS)[number][0]

const WINDOWS = [
  ['any', 'Any deadline'],
  ['1', 'Within 24 hours'],
  ['3', 'Within 3 days'],
  ['7', 'Within 7 days'],
  ['30', 'Within 30 days'],
] as const

interface Filters {
  q: string
  cat: string
  stage: Stage
  min: string
  max: string
  within: string
  sort: Sort
}

const DEFAULTS: Filters = { q: '', cat: 'All', stage: 'all', min: '', max: '', within: 'any', sort: 'newest' }

function fromUrl(): Filters {
  const p = new URLSearchParams(window.location.search)
  const pick = <T extends string>(v: string | null, allowed: readonly T[], fallback: T): T => (v && (allowed as readonly string[]).includes(v) ? (v as T) : fallback)
  return {
    q: p.get('q') ?? '',
    cat: pick(p.get('cat'), ['All', ...CATEGORIES], 'All'),
    stage: pick(p.get('stage'), STAGES.map((s) => s[0]), 'all'),
    min: (p.get('min') ?? '').replace(/\D/g, ''),
    max: (p.get('max') ?? '').replace(/\D/g, ''),
    within: pick(p.get('within'), WINDOWS.map((w) => w[0]), 'any'),
    sort: pick(p.get('sort'), SORTS.map((s) => s[0]), 'newest'),
  }
}

const stageOf = (b: Bounty, now: number): Stage => {
  const p: Phase = phaseOf(b, now)
  return p === 'refunded' || p === 'cancelled' ? 'completed' : p
}

function sorter(sort: Sort): (a: Bounty, b: Bounty) => number {
  switch (sort) {
    case 'prize':
      return (a, b) => b.prize - a.prize
    case 'prize-asc':
      return (a, b) => a.prize - b.prize
    case 'deadline':
      return (a, b) => a.deadline - b.deadline
    case 'deadline-desc':
      return (a, b) => b.deadline - a.deadline
    case 'entries':
      return (a, b) => b.entryCount - a.entryCount
    case 'entries-asc':
      return (a, b) => a.entryCount - b.entryCount
    default:
      return () => 0
  }
}

const selectCls = clsx(inputCls, 'pr-8')

export default function Browse() {
  const { bounties, isLoading } = useAppData()
  const now = useNow()
  const [f, setF] = useState<Filters>(fromUrl)
  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setF((cur) => ({ ...cur, [k]: v }))

  useEffect(() => {
    const p = new URLSearchParams()
    for (const k of Object.keys(DEFAULTS) as (keyof Filters)[]) if (f[k] !== DEFAULTS[k]) p.set(k, f[k])
    const qs = p.toString()
    window.history.replaceState(null, '', paths.browse + (qs ? `?${qs}` : ''))
  }, [f])

  const active = (Object.keys(DEFAULTS) as (keyof Filters)[]).some((k) => k !== 'stage' && f[k] !== DEFAULTS[k])

  const base = useMemo(() => {
    const q = f.q.trim().toLowerCase()
    const min = f.min ? Number(f.min) : 0
    const max = f.max ? Number(f.max) : Infinity
    const windowMs = f.within === 'any' ? Infinity : Number(f.within) * 86_400_000
    return bounties.filter((b) => {
      if (f.cat !== 'All' && b.category !== f.cat) return false
      if (q && !`${b.title} ${b.brief} ${b.hostLabel} ${b.tags.join(' ')}`.toLowerCase().includes(q)) return false
      if (b.prize < min || b.prize > max) return false
      if (windowMs !== Infinity && (b.deadline <= now || b.deadline - now > windowMs)) return false
      return true
    })
  }, [bounties, f.cat, f.q, f.min, f.max, f.within, now])

  const counts = useMemo(() => {
    const c: Record<Stage, number> = { all: base.length, open: 0, closing: 0, judging: 0, completed: 0 }
    for (const b of base) c[stageOf(b, now)] += 1
    return c
  }, [base, now])

  const list = useMemo(() => {
    const out = base.filter((b) => f.stage === 'all' || stageOf(b, now) === f.stage)
    return f.sort === 'newest' ? out : [...out].sort(sorter(f.sort))
  }, [base, f.stage, f.sort, now])

  const clear = () => setF({ ...DEFAULTS, stage: f.stage })

  return (
    <Page>
      <h1 className="t-page">Bounties</h1>

      <div className="mt-6 space-y-3">
        <div className="relative">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
          <input value={f.q} onChange={(e) => set('q', e.target.value)} placeholder="Search title, host or tag" aria-label="Search bounties" className={clsx(inputCls, 'pl-9')} />
        </div>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
          <select aria-label="Category" value={f.cat} onChange={(e) => set('cat', e.target.value)} className={selectCls}>
            {['All', ...CATEGORIES].map((c) => <option key={c} value={c}>{c === 'All' ? 'All categories' : c}</option>)}
          </select>
          <select aria-label="Deadline" value={f.within} onChange={(e) => set('within', e.target.value)} className={selectCls}>
            {WINDOWS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <input aria-label="Minimum prize" inputMode="numeric" placeholder="Min prize $" value={f.min} onChange={(e) => set('min', e.target.value.replace(/\D/g, '').slice(0, 7))} className={inputCls} />
          <input aria-label="Maximum prize" inputMode="numeric" placeholder="Max prize $" value={f.max} onChange={(e) => set('max', e.target.value.replace(/\D/g, '').slice(0, 7))} className={inputCls} />
          <select aria-label="Sort" value={f.sort} onChange={(e) => set('sort', e.target.value as Sort)} className={clsx(selectCls, 'col-span-2 lg:col-span-1')}>
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
      </div>

      <div className="no-scrollbar mt-5 flex items-center gap-1 overflow-x-auto border-b border-edge" role="tablist" aria-label="Stage">
        {STAGES.map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={f.stage === id}
            onClick={() => set('stage', id)}
            className={clsx('btn -mb-px inline-flex min-h-[44px] shrink-0 items-center gap-1.5 border-b-2 px-3 text-sm', f.stage === id ? 'border-lime text-white' : 'border-transparent text-mute hover:text-white')}
          >
            {label}
            <span className="tnum text-xs text-mute">{counts[id]}</span>
          </button>
        ))}
        {active ? (
          <button onClick={clear} className="btn ml-auto inline-flex min-h-[44px] shrink-0 items-center gap-1 px-2 text-[13px] text-mute hover:text-white">
            <X size={13} /> Clear filters
          </button>
        ) : null}
      </div>

      <div className="mt-5">
        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => <BountyCardSkeleton key={i} />)}
          </div>
        ) : list.length === 0 ? (
          <EmptyState title="No bounty matches these filters." action={active ? <Button variant="outline" onClick={clear}>Clear filters</Button> : <Button onClick={() => navigate(paths.create)}>Create bounty</Button>} />
        ) : (
          <>
            <p className="tnum mb-3 text-xs text-mute">{list.length} {list.length === 1 ? 'bounty' : 'bounties'}</p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((b, i) => <BountyCard key={b.id} bounty={b} index={i} />)}
            </div>
          </>
        )}
      </div>
    </Page>
  )
}
