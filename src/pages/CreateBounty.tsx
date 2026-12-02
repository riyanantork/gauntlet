import { useMemo, useState } from 'react'
import { ArrowLeft, Check, ExternalLink, Minus, Plus } from 'lucide-react'
import clsx from 'clsx'
import { toast } from 'sonner'
import { CreateSummary } from '@/components/CreateSummary'
import { Page } from '@/components/Layout'
import { Button, Field, Spinner, inputCls } from '@/components/ui'
import { useWallet } from '@/hooks/walletContext'
import { useFeeBps, useUsdcBalance } from '@/hooks/data'
import { useEscrow } from '@/hooks/useEscrow'
import { colorway } from '@/lib/categories'
import { MAX_DURATION_MS, MAX_METADATA_BYTES, SPLITS, byteLength, encodeMetadata, friendlyError, isRejection, txUrl } from '@/lib/escrow'
import { Link, navigate, paths } from '@/lib/router'
import { CATEGORIES, JUDGING_METHODS, type Category } from '@/lib/types'
import { formatUsdc, parseUsdc } from '@/onchain-money'

const DEADLINES = [
  { label: '1 hour', ms: 3_600_000 },
  { label: '1 day', ms: 86_400_000 },
  { label: '3 days', ms: 3 * 86_400_000 },
  { label: '7 days', ms: 7 * 86_400_000 },
  { label: '14 days', ms: 14 * 86_400_000 },
  { label: '30 days', ms: 30 * 86_400_000 },
]
const MIN_LEAD_MS = 15 * 60_000

type Phase = 'idle' | 'approving' | 'creating' | 'done'

function toLocalInput(ms: number): string {
  const d = new Date(ms - new Date().getTimezoneOffset() * 60_000)
  return d.toISOString().slice(0, 16)
}

export default function CreateBounty() {
  const { ensureConnected, isConnected } = useWallet()
  const escrow = useEscrow()
  const feeBps = useFeeBps()
  const balance = useUsdcBalance()

  const [step, setStep] = useState(1)
  const [tried, setTried] = useState(false)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<Category>('Design')
  const [brief, setBrief] = useState('')
  const [method, setMethod] = useState<(typeof JUDGING_METHODS)[number]['id']>('host')
  const [criteria, setCriteria] = useState('')
  const [tags, setTags] = useState('')
  const [prizeStr, setPrizeStr] = useState('500')
  const [places, setPlaces] = useState(3)
  const [preset, setPreset] = useState<number | null>(7 * 86_400_000)
  const [custom, setCustom] = useState('')
  const [understood, setUnderstood] = useState(false)
  const [phase, setPhase] = useState<Phase>('idle')
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<{ id?: string; hash: string } | null>(null)

  const prizeValid = /^\d{1,7}$/.test(prizeStr) && Number(prizeStr) >= 1
  const prize = prizeValid ? Number(prizeStr) : 0
  const prizeRaw = prizeValid ? parseUsdc(prizeStr) : 0n
  const feeRaw = (prizeRaw * BigInt(feeBps)) / 10_000n
  const fee = Number(formatUsdc(feeRaw))
  const bps = SPLITS[places]

  const deadlineMs = useMemo(() => {
    if (preset !== null) return Date.now() + preset
    const t = custom ? new Date(custom).getTime() : NaN
    return Number.isFinite(t) ? t : null
    // recompute when inputs change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset, custom, step])

  const criteriaList = criteria.split('\n').map((c) => c.trim()).filter(Boolean).slice(0, 8)
  const errors = {
    title: title.trim().length < 6 ? 'Title needs at least 6 characters.' : title.length > 90 ? 'Title is over 90 characters.' : null,
    brief: brief.trim().length < 40 ? 'Brief needs at least 40 characters.' : brief.length > 2600 ? 'Brief is over 2,600 characters.' : null,
    prize: !prizeValid ? 'Enter a whole-dollar prize of $1 or more.' : null,
    deadline:
      deadlineMs === null
        ? 'Pick when entries close.'
        : deadlineMs < Date.now() + MIN_LEAD_MS
          ? 'Deadline must be at least 15 minutes away.'
          : deadlineMs > Date.now() + MAX_DURATION_MS
            ? 'Deadline must be within 90 days.'
            : null,
  }
  const metadata = encodeMetadata({
    v: 1,
    title: title.trim(),
    category,
    brief: brief.trim(),
    judgingMethod: JUDGING_METHODS.find((m) => m.id === method)!.label,
    criteria: criteriaList,
    tags: tags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean).slice(0, 5),
  })
  const sizeError = byteLength(metadata) > MAX_METADATA_BYTES ? 'Details are too long. Shorten the brief or criteria.' : null

  const stepErrors = [
    [errors.title, errors.brief, sizeError],
    [errors.prize, errors.deadline],
    [] as (string | null)[],
  ]
  const canAdvance = (s: number) => stepErrors[s - 1].every((e) => !e)

  const next = () => {
    setTried(true)
    if (!canAdvance(step)) {
      toast.error('Fix the highlighted fields to continue.')
      return
    }
    setTried(false)
    setStep((s) => Math.min(3, s + 1))
  }

  const total = prize + fee
  const insufficient = balance.value !== undefined && total > balance.value

  const fund = async () => {
    if (!ensureConnected('Connect a wallet to fund your bounty.')) return
    if (!canAdvance(1) || !canAdvance(2)) return
    if (balance.raw !== undefined && prizeRaw + feeRaw > balance.raw) {
      setError('Not enough USDC. Use Get test USDC in the sidebar.')
      return
    }
    setError(null)
    try {
      const need = prizeRaw + feeRaw
      const current = await escrow.allowance()
      if (current < need) {
        setPhase('approving')
        await escrow.approve(need)
      }
      setPhase('creating')
      const deadlineSec = Math.floor(((deadlineMs ?? 0) < Date.now() + MIN_LEAD_MS ? Date.now() + MIN_LEAD_MS : (deadlineMs as number)) / 1000)
      const out = await escrow.createBounty(metadata, prizeRaw, bps, deadlineSec)
      setResult({ id: out.id, hash: out.hash })
      setPhase('done')
      balance.refresh()
      toast.success('Prize locked. Bounty is live.')
    } catch (e) {
      setPhase('idle')
      if (!isRejection(e)) setError(friendlyError(e))
    }
  }

  const busy = phase === 'approving' || phase === 'creating'

  if (phase === 'done' && result) {
    return (
      <Page>
        <div className="mx-auto max-w-md rounded-xl border border-edge bg-panel p-6">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-lime text-ink"><Check size={18} strokeWidth={3} /></span>
          <h1 className="t-page mt-4">Bounty is live</h1>
          <p className="mt-1 text-sm text-mute">{usd0(total)} USDC is locked in escrow.</p>
          <div className="mt-5 flex flex-col gap-2">
            {result.id ? <Button onClick={() => navigate(paths.bounty(result.id!))}>View bounty</Button> : null}
            <Button variant="outline" onClick={() => navigate(`${paths.home}#open-now`)}>See it in Open now</Button>
            <a href={txUrl(result.hash)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center justify-center gap-1.5 text-[13px] text-mute hover:text-white">
              Funding transaction <ExternalLink size={13} />
            </a>
          </div>
        </div>
      </Page>
    )
  }

  const stepLabels = ['Task', 'Prize and deadline', 'Fund']
  const show = (e: string | null) => (tried ? e : null)
  const label = 'mb-1.5 block text-[13px] font-medium text-white/80'
  const choice = (on: boolean) => clsx('btn inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-3 text-sm sm:min-h-[36px]', on ? 'border-lime/60 bg-lime/10 text-white' : 'border-edge text-white/75 hover:bg-white/[0.04]')

  return (
    <Page>
      <Link to={paths.browse} className="mb-4 inline-flex min-h-[44px] items-center gap-1.5 text-[13px] text-mute hover:text-white sm:min-h-0">
        <ArrowLeft size={14} /> Bounties
      </Link>
      <h1 className="t-page">Create bounty</h1>

      <ol className="mt-5 flex gap-1 border-b border-edge" aria-label="Progress">
        {stepLabels.map((l, i) => {
          const n = i + 1
          return (
            <li key={l}>
              <button
                onClick={() => (n < step ? setStep(n) : undefined)}
                disabled={n > step}
                aria-current={step === n ? 'step' : undefined}
                className={clsx('btn -mb-px inline-flex min-h-[44px] items-center gap-2 border-b-2 px-3 text-sm', step === n ? 'border-lime text-white' : step > n ? 'border-transparent text-white/70' : 'border-transparent text-mute')}
              >
                <span className="tnum text-xs text-mute">{step > n ? <Check size={12} /> : n}</span>
                <span className={step === n ? '' : 'hidden sm:inline'}>{l}</span>
              </button>
            </li>
          )
        })}
      </ol>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          {step === 1 ? (
            <>
              <Field label="Title" error={show(errors.title)}>
                <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} placeholder="Poster series for a jazz festival" className={inputCls} />
              </Field>
              <div>
                <span className={label}>Category</span>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((c) => {
                    const Icon = colorway(c).icon
                    return (
                      <button key={c} onClick={() => setCategory(c)} aria-pressed={category === c} className={choice(category === c)}>
                        <Icon size={14} /> {c}
                      </button>
                    )
                  })}
                </div>
              </div>
              <Field label="Brief" error={show(errors.brief)}>
                <textarea value={brief} onChange={(e) => setBrief(e.target.value)} rows={7} placeholder="What to deliver, in what format, and what a winning entry looks like." className={clsx(inputCls, 'resize-y')} />
              </Field>
              <div>
                <span className={label}>Judging</span>
                <div className="flex flex-wrap gap-2">
                  {JUDGING_METHODS.map((m) => (
                    <button key={m.id} onClick={() => setMethod(m.id)} aria-pressed={method === m.id} className={choice(method === m.id)}>{m.label}</button>
                  ))}
                </div>
              </div>
              <Field label="Criteria" hint="One per line.">
                <textarea value={criteria} onChange={(e) => setCriteria(e.target.value)} rows={4} placeholder={'Memorable and distinct (40%)\nWorks at small sizes (30%)\nFollows the brief (30%)'} className={clsx(inputCls, 'resize-y')} />
              </Field>
              <Field label="Tags" hint="Optional. Comma separated.">
                <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="logo, vector" className={inputCls} />
              </Field>
              {show(sizeError) ? <p className="text-xs text-pink">{sizeError}</p> : null}
            </>
          ) : null}

          {step === 2 ? (
            <>
              <Field label="Prize pool (USDC)" error={show(errors.prize)} hint="Whole dollars. Minimum $1.">
                <div className="relative">
                  <span className="fig pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xl text-mute">$</span>
                  <input value={prizeStr} onChange={(e) => setPrizeStr(e.target.value.replace(/\D/g, '').slice(0, 7))} inputMode="numeric" className={clsx(inputCls, 'fig !min-h-[52px] pl-8 !text-2xl')} aria-label="Prize pool in USDC" />
                </div>
              </Field>
              <div className="flex flex-wrap gap-2">
                {[100, 500, 1000, 5000].map((v) => (
                  <button key={v} onClick={() => setPrizeStr(String(v))} className={choice(prizeStr === String(v))}>${v.toLocaleString('en-US')}</button>
                ))}
              </div>
              <div>
                <span className={label}>Paid places</span>
                <div className="inline-flex items-center rounded-lg border border-edge">
                  <button onClick={() => setPlaces((p) => Math.max(1, p - 1))} disabled={places <= 1} aria-label="Fewer places" className="btn flex h-11 w-11 items-center justify-center text-mute hover:text-white disabled:opacity-40 sm:h-10 sm:w-10"><Minus size={15} /></button>
                  <span className="fig w-10 text-center text-lg">{places}</span>
                  <button onClick={() => setPlaces((p) => Math.min(10, p + 1))} disabled={places >= 10} aria-label="More places" className="btn flex h-11 w-11 items-center justify-center text-mute hover:text-white disabled:opacity-40 sm:h-10 sm:w-10"><Plus size={15} /></button>
                </div>
              </div>
              <div>
                <span className={label}>Deadline</span>
                <div className="flex flex-wrap gap-2">
                  {DEADLINES.map((d) => (
                    <button key={d.label} onClick={() => { setPreset(d.ms); setCustom('') }} aria-pressed={preset === d.ms} className={choice(preset === d.ms)}>{d.label}</button>
                  ))}
                </div>
                <div className="mt-3">
                  <Field label="Or an exact time" error={show(errors.deadline)}>
                    <input type="datetime-local" value={custom} min={toLocalInput(Date.now() + MIN_LEAD_MS)} onChange={(e) => { setCustom(e.target.value); setPreset(null) }} className={inputCls} />
                  </Field>
                </div>
              </div>
            </>
          ) : null}

          {step === 3 ? (
            <>
              <ol className="divide-y divide-edge rounded-xl border border-edge bg-panel">
                <FundStep n={1} title="Allow USDC" state={phase === 'approving' ? 'active' : phase === 'creating' ? 'done' : 'idle'} />
                <FundStep n={2} title={`Lock ${usd0(total)} and publish`} state={phase === 'creating' ? 'active' : 'idle'} />
              </ol>
              <div className="rounded-xl border border-sun/40 bg-sun/[0.06] p-4">
                <p className="text-sm font-medium text-sun">Funding locks {usd0(total)} USDC in escrow.</p>
                <p className="mt-1 text-sm text-white/75">You cannot withdraw it after publishing, except by cancelling while the bounty has no entries.</p>
                <label className="mt-3 flex min-h-[44px] cursor-pointer items-center gap-3 text-sm">
                  <input type="checkbox" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} className="h-4 w-4 shrink-0 accent-[#C6FF3D]" />
                  I understand the prize will be locked.
                </label>
              </div>
              {error ? <p className="text-sm text-pink" role="alert">{error}</p> : null}
              <Button size="lg" loading={busy} disabled={(insufficient && isConnected) || !understood} className="w-full" onClick={() => void fund()}>
                {busy ? (phase === 'approving' ? 'Confirm allowance in wallet' : 'Confirm in wallet') : isConnected ? `Fund ${usd0(total)} and publish` : 'Connect wallet to fund'}
              </Button>
              {insufficient && isConnected ? <p className="text-center text-xs text-pink">Not enough USDC. Use Get test USDC in the sidebar.</p> : null}
            </>
          ) : null}

          <div className="flex items-center justify-between border-t border-edge pt-4">
            <Button variant="ghost" icon={ArrowLeft} disabled={step === 1 || busy} onClick={() => setStep((s) => Math.max(1, s - 1))}>Back</Button>
            {step < 3 ? <Button onClick={next}>Continue</Button> : null}
          </div>
        </div>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          <CreateSummary title={title} prize={prize} fee={fee} feeBps={feeBps} bps={bps} deadline={deadlineMs} balance={isConnected ? balance.value : undefined} />
        </aside>
      </div>
    </Page>
  )
}

function usd0(n: number) {
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })
}

function FundStep({ n, title, state }: { n: number; title: string; state: 'idle' | 'active' | 'done' }) {
  return (
    <li className="flex items-center gap-3 px-4 py-3 text-sm">
      <span className={clsx('flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs', state === 'done' ? 'border-lime bg-lime text-ink' : state === 'active' ? 'border-lime text-lime' : 'border-edge text-mute')}>
        {state === 'done' ? <Check size={13} strokeWidth={3} /> : state === 'active' ? <Spinner /> : n}
      </span>
      <span className={state === 'idle' ? 'text-white/75' : ''}>{title}</span>
    </li>
  )
}
