import { ExternalLink, FileText, Link2 } from 'lucide-react'
import clsx from 'clsx'
import { bytes } from '@/lib/format'
import type { Entry } from '@/lib/types'

export type EntryState = 'submitted' | 'reviewing' | 'scored' | 'winner' | 'not-selected' | 'removed'

export const STATE_COPY: Record<EntryState, { label: string; cls: string }> = {
  submitted: { label: 'Submitted', cls: 'border-edge text-mute' },
  reviewing: { label: 'In review', cls: 'border-sun/40 text-sun' },
  scored: { label: 'Scored', cls: 'border-white/25 text-white' },
  winner: { label: 'Winner', cls: 'border-lime/50 bg-lime/10 text-lime' },
  'not-selected': { label: 'Not selected', cls: 'border-edge text-mute' },
  removed: { label: 'Removed', cls: 'border-pink/40 text-pink' },
}

export function entryState(e: Entry, opts: { finalized: boolean; won: boolean; judging: boolean }): EntryState {
  if (e.disqualified) return 'removed'
  if (opts.finalized) return opts.won ? 'winner' : 'not-selected'
  if (e.score !== null) return 'scored'
  return opts.judging ? 'reviewing' : 'submitted'
}

export function StateChip({ state }: { state: EntryState }) {
  const c = STATE_COPY[state]
  return <span className={clsx('inline-flex whitespace-nowrap rounded-md border px-1.5 py-0.5 text-xs', c.cls)}>{c.label}</span>
}

export function EntryBody({ entry }: { entry: Entry }) {
  const { links, files, note } = entry.content
  return (
    <div className="space-y-3 text-sm">
      {note ? <p className="border-l-2 border-edge pl-3 text-white/80">{note}</p> : null}
      {links.length > 0 ? (
        <ul className="space-y-1">
          {links.map((l, i) => (
            <li key={i}>
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-2 hover:text-lime">
                <Link2 size={13} className="shrink-0 text-mute" />
                <span className="truncate">{l.label || l.url}</span>
                <ExternalLink size={11} className="shrink-0 opacity-50" />
              </a>
            </li>
          ))}
        </ul>
      ) : null}
      {files.length > 0 ? (
        <ul className="space-y-1">
          {files.map((f, i) => (
            <li key={i} className="flex items-center gap-2 text-white/80">
              <FileText size={13} className="shrink-0 text-mute" />
              <span className="truncate">{f.name}</span>
              <span className="text-xs text-mute">{bytes(f.size)}</span>
              {f.sha256 ? (
                <span title={`SHA-256 ${f.sha256}`} className="font-mono text-[11px] text-mute">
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
