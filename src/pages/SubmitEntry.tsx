import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, FileText, Paperclip, Plus, Trash2 } from 'lucide-react'
import clsx from 'clsx'
import { toast } from 'sonner'
import { StateChip, entryState, type EntryState } from '@/components/EntryCard'
import { Page } from '@/components/Layout'
import { Button, EmptyState, Field, Skeleton, inputCls } from '@/components/ui'
import { useWallet } from '@/hooks/walletContext'
import { newPreviewEntry, savePreview, useBounty, useEntries, useNow } from '@/hooks/data'
import { useEscrow } from '@/hooks/useEscrow'
import { MAX_ENTRY_BYTES, byteLength, encodeEntry, friendlyError, isRejection } from '@/lib/escrow'
import { bytes } from '@/lib/format'
import { Link, navigate, paths } from '@/lib/router'
import type { EntryContent } from '@/lib/types'
import { Countdown } from '@/components/bits'
import { acceptsEntries, phaseOf } from '@/lib/lifecycle'

const MAX_FILES = 4
const MAX_FILE_BYTES = 50 * 1024 * 1024

async function sha256(file: File): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

function validUrl(u: string): boolean {
  try {
    const p = new URL(u)
    return p.protocol === 'https:' || p.protocol === 'http:'
  } catch {
    return false
  }
}

const TIMELINE: { id: EntryState | 'none'; label: string }[] = [
  { id: 'submitted', label: 'Submitted' },
  { id: 'reviewing', label: 'In review' },
  { id: 'scored', label: 'Scored' },
  { id: 'winner', label: 'Result' },
]

export default function SubmitEntry({ id }: { id: string }) {
  const { bounty, isLoading, notFound } = useBounty(id)
  const { entries } = useEntries(bounty)
  const { address, isConnected, ensureConnected, openConnect } = useWallet()
  const escrow = useEscrow()
  const now = useNow()

  const mine = entries.find((e) => address && e.maker.toLowerCase() === address.toLowerCase())
  const [links, setLinks] = useState<{ label: string; url: string }[]>([{ label: '', url: '' }])
  const [files, setFiles] = useState<EntryContent['files']>([])
  const [note, setNote] = useState('')
  const [hashing, setHashing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [tried, setTried] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const hydrated = useRef<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (mine && hydrated.current !== `${mine.id}-${mine.maker}`) {
      hydrated.current = `${mine.id}-${mine.maker}`
      setLinks(mine.content.links.length ? mine.content.links.map((l) => ({ label: l.label ?? '', url: l.url })) : [{ label: '', url: '' }])
      setFiles(mine.content.files)
      setNote(mine.content.note)
    }
  }, [mine])

  if (isLoading)
    return (
      <Page className="space-y-4">
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-96" />
      </Page>
    )
  if (notFound || !bounty)
    return (
      <Page>
        <EmptyState title="Bounty not found." action={<Button onClick={() => navigate(paths.browse)}>Browse bounties</Button>} />
      </Page>
    )

  const phase = phaseOf(bounty, now)
  const isHost = !!address && bounty.host.toLowerCase() === address.toLowerCase()
  const closed = !acceptsEntries(phase)
  const filledLinks = links.filter((l) => l.url.trim())
  const content: EntryContent = {
    links: filledLinks.map((l) => ({ ...(l.label.trim() ? { label: l.label.trim() } : {}), url: l.url.trim() })),
    files,
    note: note.trim(),
  }
  const size = byteLength(encodeEntry(content))
  const badLink = filledLinks.find((l) => !validUrl(l.url.trim()))
  const empty = filledLinks.length === 0 && files.length === 0
  const problem = empty
    ? 'Add a link or a file.'
    : badLink
      ? 'Links must start with https://'
      : size > MAX_ENTRY_BYTES
        ? 'Entry is too long. Shorten the note or drop a link.'
        : null

  const addFiles = async (list: FileList | null) => {
    if (!list) return
    const incoming = Array.from(list)
    if (files.length + incoming.length > MAX_FILES) {
      toast.error(`Up to ${MAX_FILES} files. Use a link for more.`)
      return
    }
    setHashing(true)
    try {
      const out: EntryContent['files'] = []
      for (const f of incoming) {
        if (f.size > MAX_FILE_BYTES) {
          toast.error(`${f.name} is over 50 MB. Use a link.`)
          continue
        }
        out.push({ name: f.name, size: f.size, sha256: await sha256(f) })
      }
      setFiles((cur) => [...cur, ...out])
    } finally {
      setHashing(false)
    }
  }

  const submit = async () => {
    setTried(true)
    if (!ensureConnected('Connect a wallet to submit your entry.')) return
    if (problem) return
    setError(null)
    setBusy(true)
    try {
      if (bounty.source === 'sample') {
        savePreview(bounty.id, newPreviewEntry(bounty.id, address!, content))
        toast.success('Entry submitted. It is in the list now.')
      } else {
        await escrow.submitEntry(bounty.id, encodeEntry(content), !!mine)
        toast.success(mine ? 'Entry updated. Score reset.' : 'Entry submitted.')
      }
      navigate(paths.bounty(bounty.id))
    } catch (e) {
      if (!isRejection(e)) setError(friendlyError(e))
    } finally {
      setBusy(false)
    }
  }

  const state = mine ? entryState(mine, { finalized: phase === 'completed', won: false, judging: phase === 'judging' }) : null
  const stepIndex = state === 'submitted' ? 0 : state === 'reviewing' ? 1 : state === 'scored' ? 2 : state ? 3 : -1

  return (
    <Page className="max-w-2xl">
      <Link to={paths.bounty(bounty.id)} className="mb-4 inline-flex min-h-[44px] items-center gap-1.5 text-[13px] text-mute hover:text-white sm:min-h-0">
        <ArrowLeft size={14} /> Bounty
      </Link>
      <h1 className="t-page">{mine ? 'Edit entry' : 'Submit entry'}</h1>
      <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-mute">
        <span>{bounty.title}</span>
        {!closed ? <Countdown deadline={bounty.deadline} className="text-sm" /> : null}
      </p>

      {mine ? (
        <div className="mt-5 rounded-xl border border-edge bg-panel p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm">Status</span>
            {state ? <StateChip state={state} /> : null}
          </div>
          <ol className="flex items-center gap-3" aria-label="Entry status">
            {TIMELINE.map((t, i) => (
              <li key={t.id} className="flex flex-1 flex-col gap-1.5">
                <span className={clsx('h-1 rounded-full', i <= stepIndex ? 'bg-lime' : 'bg-white/10')} />
                <span className={clsx('text-xs', i <= stepIndex ? 'text-white' : 'text-mute')}>{t.label}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {closed ? (
        <div className="mt-6">
          <EmptyState title="Entries are locked." action={<Button onClick={() => navigate(paths.browse)}>Browse bounties</Button>} />
        </div>
      ) : isHost ? (
        <div className="mt-6">
          <EmptyState title="You host this bounty and cannot enter it." action={<Button onClick={() => navigate(paths.bounty(bounty.id))}>Back to bounty</Button>} />
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {bounty.source === 'sample' ? <p className="rounded-lg border border-edge px-3 py-2 text-xs text-mute">Featured bounty: this entry is stored on this device only.</p> : null}

          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-white/80">Links</span>
            <div className="space-y-2">
              {links.map((l, i) => (
                <div key={i} className="grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
                  <input value={l.label} onChange={(e) => setLinks((cur) => cur.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} placeholder="Label" aria-label={`Link ${i + 1} label`} className={inputCls} />
                  <input value={l.url} onChange={(e) => setLinks((cur) => cur.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} placeholder="https://" aria-label={`Link ${i + 1} address`} className={inputCls} />
                  <button onClick={() => setLinks((cur) => (cur.length > 1 ? cur.filter((_, j) => j !== i) : [{ label: '', url: '' }]))} aria-label="Remove link" className="btn flex h-11 w-11 items-center justify-center rounded-lg text-mute hover:bg-white/[0.06] hover:text-white sm:h-10 sm:w-10"><Trash2 size={15} /></button>
                </div>
              ))}
            </div>
            {links.length < 5 ? (
              <button onClick={() => setLinks((cur) => [...cur, { label: '', url: '' }])} className="btn mt-1 inline-flex min-h-[44px] items-center gap-1.5 text-[13px] text-mute hover:text-white"><Plus size={14} /> Add link</button>
            ) : null}
          </div>

          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-white/80">Files</span>
            <input ref={fileInput} type="file" multiple className="hidden" onChange={(e) => { void addFiles(e.target.files); e.target.value = '' }} />
            <button
              onClick={() => fileInput.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); void addFiles(e.dataTransfer.files) }}
              disabled={hashing}
              className="btn flex min-h-[64px] w-full items-center justify-center gap-2 rounded-lg border border-dashed border-edge text-sm text-mute hover:border-white/30 hover:text-white"
            >
              <Paperclip size={15} />
              {hashing ? 'Fingerprinting…' : `Add files (up to ${MAX_FILES}, 50 MB each)`}
            </button>
            {files.length > 0 ? (
              <ul className="mt-2 divide-y divide-edge rounded-lg border border-edge">
                {files.map((f, i) => (
                  <li key={i} className="flex items-center gap-3 px-3 py-2 text-sm">
                    <FileText size={14} className="shrink-0 text-mute" />
                    <span className="min-w-0 flex-1 truncate">{f.name}</span>
                    <span className="tnum text-xs text-mute">{bytes(f.size)}</span>
                    <button onClick={() => setFiles((cur) => cur.filter((_, j) => j !== i))} aria-label={`Remove ${f.name}`} className="btn flex h-10 w-10 items-center justify-center rounded-lg text-mute hover:text-white"><Trash2 size={14} /></button>
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="mt-1.5 text-xs text-mute">Only a SHA-256 fingerprint is stored. Add a download link too.</p>
          </div>

          <Field label="Note to the judges" hint={`${note.length}/600`}>
            <textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 600))} rows={4} className={clsx(inputCls, 'resize-y')} />
          </Field>

          {tried && problem ? <p className="text-sm text-pink" role="alert">{problem}</p> : null}
          {error ? <p className="text-sm text-pink" role="alert">{error}</p> : null}
          {!isConnected ? (
            <Button size="lg" className="w-full" onClick={() => openConnect('Connect a wallet to submit your entry.')}>Connect wallet</Button>
          ) : (
            <Button size="lg" loading={busy} disabled={hashing} className="w-full" onClick={() => void submit()}>
              {mine ? 'Update entry' : 'Submit entry'}
            </Button>
          )}
        </div>
      )}
    </Page>
  )
}
