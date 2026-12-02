import { useState } from 'react'
import { ChevronDown, ExternalLink, FileText, Link2, ShieldAlert } from 'lucide-react'
import clsx from 'clsx'
import { bytes, scoreText, timeAgo } from '@/lib/format'
import type { Entry } from '@/lib/types'
import { MakerLink } from './bits'

export type EntryState = 'submitted' | 'reviewing' | 'scored' | 'winner' | 'not-selected' | 'removed'

export const STATE_COPY: Record<EntryState, { label: string; cls: string }> = {
  submitted: { label: 'Submitted', cls: 'bg-white/10 text-white' },
  reviewing: { label: 'In review', cls: 'bg-sun/20 text-sun' },
  scored: { label: 'Scored', cls: 'bg-cyan/20 text-cyan' },
  winner: { label: 'Winner', cls: 'bg-lime text-ink' },
  'not-selected': { label: 'Not selected', cls: 'bg-white/10 text-mute' },
  removed: { label: 'Removed by host', cls: 'bg-pink/20 text-pink' },
}

export function entryState(e: Entry, opts: { finalized: boolean; won: boolean; judging: boolean }): EntryState {
  if (e.disqualified) return 'removed'
  if (opts.finalized) return opts.won ? 'winner' : 'not-selected'
  if (e.score !== null) return 'scored'
  return opts.judging ? 'reviewing' : 'submitted'
}

export function StateChip({ state }: { state: EntryState }) {
  const c = STATE_COPY[state]
  return <span className={clsx('rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider', c.cls)}>{c.label}</span>
}

export function EntryBody({ entry }: { entry: Entry }) {
  const { links, files, note } = entry.content
  return (
    <div className="space-y-3 text-sm">
      {note ? <p className="rounded-xl bg-white/[0.04] p-3 text-white/80">“{note}”</p> : null}
      {links.length > 0 ? (
        <ul className="space-y-1.5">
          {links.map((l, i) => (
            <li key={i}>
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-2 font-bold text-lime hover:underline">
                <Link2 size={14} className="shrink-0" />
                <span className="truncate">{l.label || l.url}</span>
                <ExternalLink size={12} className="shrink-0 opacity-60" />
              </a>
            </li>
          ))}
        </ul>
      ) : null}
      {files.length > 0 ? (
        <ul className="space-y-1.5">
          {files.map((f, i) => (
            <li key={i} className="flex items-center gap-2 text-white/80">
              <FileText size={14} className="shrink-0 text-cyan" />
              <span className="truncate font-bold">{f.name}</span>
              <span className="text-xs text-mute">{bytes(f.size)}</span>
              {f.sha256 ? (
                <span title={`SHA-256 ${f.sha256}`} className="rounded-md bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-mute">
                  #{f.sha256.slice(0, 8)}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {links.length === 0 && files.length === 0 && !note ? <p className="text-mute">No attachments.</p> : null}
    </div>
  )
}

export function EntryCard({
  entry,
  state,
  mine,
  rank,
}: {
  entry: Entry
  state: EntryState
  mine: boolean
  rank?: number | null
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className={clsx('rounded-2xl border bg-white/[0.03]', mine ? 'border-lime/50' : 'border-white/10', entry.disqualified && 'opacity-60')}>
      <div className="flex min-h-[64px] items-center gap-3 p-3.5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <MakerLink id={entry.maker} label={entry.makerLabel} />
            {mine ? <span className="rounded-full bg-lime px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink">You</span> : null}
          </div>
          <div className="mt-0.5 text-xs text-mute">Submitted {timeAgo(entry.submittedAt)}{rank ? ` · Rank ${rank}` : ''}</div>
        </div>
        <span className="hidden sm:block"><StateChip state={state} /></span>
        <span className="score-num w-14 text-right text-xl">{scoreText(entry.score)}</span>
        <button
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={open ? 'Hide entry details' : 'Show entry details'}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/5 hover:bg-white/10"
        >
          <ChevronDown size={18} className={clsx('transition', open && 'rotate-180')} />
        </button>
      </div>
      <div className="px-3.5 pb-3 sm:hidden"><StateChip state={state} /></div>
      {open ? (
        <div className="border-t border-white/10 p-4">
          {entry.disqualified ? (
            <p className="mb-3 flex items-center gap-2 text-sm text-pink">
              <ShieldAlert size={15} /> The host removed this entry before the deadline.
            </p>
          ) : null}
          <EntryBody entry={entry} />
        </div>
      ) : null}
    </div>
  )
}
