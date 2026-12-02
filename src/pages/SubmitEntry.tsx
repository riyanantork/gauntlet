import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, FileText, Info, Link2, Paperclip, Plus, Send, Trash2 } from 'lucide-react'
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
        <EmptyState icon={Info} title="That bounty is not here" body="It may have been removed, or the link is wrong." action={<Button onClick={() => navigate(paths.browse)}>Browse bounties</Button>} />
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
    ? 'Add at least one link or file so the judges have something to look at.'
    : badLink
      ? 'One of your links does not look right. Start it with https://'
      : size > MAX_ENTRY_BYTES
        ? 'Your entry is a bit too long to store. Shorten the note or drop a link.'
        : null

  const addFiles = async (list: FileList | null) => {
    if (!list) return
    const incoming = Array.from(list)
    if (files.length + incoming.length > MAX_FILES) {
      toast.error(`You can attach up to ${MAX_FILES} files. Share bigger work as a link.`)
      return
    }
    setHashing(true)
    try {
      const out: EntryContent['files'] = []
      for (const f of incoming) {
        if (f.size > MAX_FILE_BYTES) {
          toast.error(`${f.name} is over 50 MB. Share it as a link instead.`)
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
        toast.success(mine ? 'Entry updated. Your score was reset for a fresh look.' : 'Entry submitted. Good luck!')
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
    <Page className="max-w-3xl">
      <Link to={paths.bounty(bounty.id)} className="mb-4 inline-flex min-h-[44px] items-center gap-2 text-sm font-bold text-mute hover:text-white">
        <ArrowLeft size={16} /> Back to bounty
      </Link>
      <h1 className="font-display text-4xl font-bold uppercase sm:text-5xl">{mine ? 'Edit your entry' : 'Submit your entry'}</h1>
      <p className="mt-2 text-mute">{bounty.title}</p>
      {!closed ? (
        <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1.5 text-sm">Closes in <Countdown deadline={bounty.deadline} /></p>
      ) : null}

      {mine ? (
        <div className="mt-6 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-bold">Your entry status</span>
            {state ? <StateChip state={state} /> : null}
          </div>
          <ol className="flex items-center gap-2" aria-label="Entry status">
            {TIMELINE.map((t, i) => (
              <li key={t.id} className="flex flex-1 items-center gap-2">
                <span className={clsx('h-2 flex-1 rounded-full', i <= stepIndex ? 'bg-lime' : 'bg-white/10')} />
                <span className={clsx('hidden text-xs font-bold sm:block', i <= stepIndex ? 'text-white' : 'text-mute')}>{t.label}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {closed ? (
        <div className="mt-6">
          <EmptyState icon={Info} title="Entries are locked" body="This bounty has passed its deadline, so new entries cannot be added. Check the leaderboard or find another bounty to enter." action={<Button onClick={() => navigate(paths.browse)}>Browse open bounties</Button>} />
        </div>
      ) : isHost ? (
        <div className="mt-6">
          <EmptyState icon={Info} title="You host this bounty" body="Hosts cannot enter their own competition. Score entries from the bounty page." action={<Button onClick={() => navigate(paths.bounty(bounty.id))}>Back to bounty</Button>} />
        </div>
      ) : (
        <div className="mt-6 space-y-6 rounded-3xl border border-white/10 bg-white/[0.03] p-5 sm:p-7">
          {bounty.source === 'sample' ? (
            <p className="flex gap-2 rounded-2xl bg-violet/15 p-3 text-sm text-white/85">
              <Info size={16} className="mt-0.5 shrink-0 text-violet" />
              This is a featured bounty, so your entry is saved on this device and appears in the list straight away. Entries on bounties created through Gauntlet are recorded onchain.
            </p>
          ) : null}

          <div>
            <span className="mb-1.5 flex items-center gap-2 text-sm font-bold"><Link2 size={15} /> Links to your work</span>
            <div className="space-y-2">
              {links.map((l, i) => (
                <div key={i} className="grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
                  <input value={l.label} onChange={(e) => setLinks((cur) => cur.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} placeholder="Label (optional)" aria-label={`Link ${i + 1} label`} className={inputCls} />
                  <input value={l.url} onChange={(e) => setLinks((cur) => cur.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} placeholder="https://" aria-label={`Link ${i + 1} address`} className={inputCls} />
                  <button onClick={() => setLinks((cur) => (cur.length > 1 ? cur.filter((_, j) => j !== i) : [{ label: '', url: '' }]))} aria-label="Remove link" className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5 hover:bg-white/10"><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
            {links.length < 5 ? (
              <button onClick={() => setLinks((cur) => [...cur, { label: '', url: '' }])} className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-lime"><Plus size={15} /> Add another link</button>
            ) : null}
          </div>

          <div>
            <span className="mb-1.5 flex items-center gap-2 text-sm font-bold"><Paperclip size={15} /> Files</span>
            <input ref={fileInput} type="file" multiple className="hidden" onChange={(e) => { void addFiles(e.target.files); e.target.value = '' }} />
            <button
              onClick={() => fileInput.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); void addFiles(e.dataTransfer.files) }}
              disabled={hashing}
              className="flex min-h-[96px] w-full flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-white/20 bg-white/[0.02] p-4 text-sm hover:border-lime/60"
            >
              <Paperclip size={20} className="text-lime" />
              <b>{hashing ? 'Fingerprinting your files…' : 'Drop files here or tap to choose'}</b>
              <span className="text-xs text-mute">Up to {MAX_FILES} files, 50 MB each</span>
            </button>
            {files.length > 0 ? (
              <ul className="mt-2 space-y-2">
                {files.map((f, i) => (
                  <li key={i} className="flex items-center gap-3 rounded-2xl bg-white/5 px-3 py-2 text-sm">
                    <FileText size={16} className="shrink-0 text-cyan" />
                    <span className="min-w-0 flex-1 truncate font-bold">{f.name}</span>
                    <span className="text-xs text-mute">{bytes(f.size)}</span>
                    <button onClick={() => setFiles((cur) => cur.filter((_, j) => j !== i))} aria-label={`Remove ${f.name}`} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10"><Trash2 size={15} /></button>
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="mt-2 text-xs text-mute">Each file gets a SHA-256 fingerprint recorded with your entry, which proves what you submitted and when. Add a download link too so the judges can open it.</p>
          </div>

          <Field label="Note to the judges" hint={`${note.length}/600. Tell them what to look at first.`}>
            <textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 600))} rows={4} placeholder="I focused on… The best part to try is…" className={clsx(inputCls, 'resize-y')} />
          </Field>

          {tried && problem ? <p className="text-sm text-pink" role="alert">{problem}</p> : null}
          {error ? <p className="rounded-2xl bg-pink/10 p-3 text-sm text-pink" role="alert">{error}</p> : null}
          {!isConnected ? (
            <Button size="lg" className="w-full" onClick={() => openConnect('Connect a wallet to submit your entry.')}>Connect wallet to submit</Button>
          ) : (
            <Button size="lg" icon={Send} loading={busy} disabled={hashing} className="w-full" onClick={() => void submit()}>
              {mine ? 'Update my entry' : 'Submit entry'}
            </Button>
          )}
          <p className="text-center text-xs text-mute">Entering is free. You only pay a small network fee in USDC.</p>
        </div>
      )}
    </Page>
  )
}
