import { useMemo, useState } from 'react'
import { AlertTriangle, ArrowLeft, ArrowRight, Check, CheckCircle2, ExternalLink, Lock, Minus, Plus } from 'lucide-react'
import clsx from 'clsx'
import { toast } from 'sonner'
import { Confetti } from '@/components/Confetti'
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
    title: title.trim().length < 6 ? 'Give your bounty a clear title (at least 6 characters).' : title.length > 90 ? 'Keep the title under 90 characters.' : null,
    brief: brief.trim().length < 40 ? 'Describe the task in at least a couple of sentences so makers know what to build.' : brief.length > 2600 ? 'The brief is too long. Trim it under 2,600 characters.' : null,
    prize: !prizeValid ? 'Enter a whole-dollar prize of at least $1.' : null,
    deadline:
      deadlineMs === null
        ? 'Pick when entries close.'
        : deadlineMs < Date.now() + MIN_LEAD_MS
          ? 'Choose a deadline at least 15 minutes from now.'
          : deadlineMs > Date.now() + MAX_DURATION_MS
            ? 'Deadlines can be at most 90 days out.'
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
  const sizeError = byteLength(metadata) > MAX_METADATA_BYTES ? 'The details are too long to store. Shorten the brief or criteria.' : null

  const stepErrors = [
    [errors.title, errors.brief, sizeError],
    [errors.prize, errors.deadline],
    [] as (string | null)[],
  ]
  const canAdvance = (s: number) => stepErrors[s - 1].every((e) => !e)

  const next = () => {
    setTried(true)
    if (!canAdvance(step)) {
      toast.error('A couple of fields need attention before you continue.')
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
      setError('Your wallet does not hold enough USDC for this pool yet. Use Get test USDC in the sidebar, then try again.')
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
      toast.success('Prize locked in escrow. Your bounty is live.')
    } catch (e) {
      setPhase('idle')
      if (!isRejection(e)) setError(friendlyError(e))
    }
  }

  const cw = colorway(category)
  const busy = phase === 'approving' || phase === 'creating'

  if (phase === 'done' && result) {
    return (
      <Page>
        <Confetti run />
        <div className="mx-auto max-w-xl rounded-[32px] p-8 text-center" style={{ background: `linear-gradient(135deg, ${cw.from}, ${cw.to})`, color: cw.ink }}>
          <CheckCircle2 size={56} className="mx-auto" />
          <h1 className="mt-4 font-display text-4xl font-bold uppercase">Your bounty is live</h1>
          <p className="mt-2 opacity-90">{usd0(total)} USDC is locked in escrow and the clock is running.</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            {result.id ? <Button className="!bg-ink text-white" onClick={() => navigate(paths.bounty(result.id!))}>View your bounty</Button> : null}
            <Button variant="ghost" className="!bg-black/25 text-white" onClick={() => navigate(`${paths.home}#open-now`)}>See it in Open Now</Button>
            <a href={txUrl(result.hash)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-black/25 px-5 font-bold">
              Funding transaction <ExternalLink size={14} />
            </a>
          </div>
        </div>
      </Page>
    )
  }

  const stepLabels = ['The task', 'Prize and deadline', 'Fund and publish']
  const show = (e: string | null) => (tried ? e : null)

  return (
    <Page>
      <Link to={paths.browse} className="mb-4 inline-flex min-h-[44px] items-center gap-2 text-sm font-bold text-mute hover:text-white">
        <ArrowLeft size={16} /> Back
      </Link>
      <h1 className="font-display text-4xl font-bold uppercase sm:text-6xl">Create a bounty</h1>
      <p className="mt-2 max-w-xl text-mute">Write the brief, choose how many places get paid, and set a deadline. Publishing moves the prize into escrow before the first entry can arrive.</p>

      <ol className="my-6 flex gap-2" aria-label="Progress">
        {stepLabels.map((l, i) => {
          const n = i + 1
          const done = step > n
          return (
            <li key={l} className="flex-1">
              <button
                onClick={() => (n < step ? setStep(n) : undefined)}
                disabled={n > step}
                className={clsx('flex min-h-[48px] w-full items-center gap-2 rounded-2xl border px-3 text-left text-sm font-bold', step === n ? 'border-lime bg-lime/10 text-lime' : done ? 'border-white/10 bg-white/5 text-white' : 'border-white/10 text-mute')}
              >
                <span className={clsx('flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs', done ? 'bg-lime text-ink' : 'bg-white/10')}>{done ? <Check size={14} strokeWidth={3} /> : n}</span>
                <span className="hidden sm:inline">{l}</span>
              </button>
            </li>
          )
        })}
      </ol>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6 rounded-3xl border border-white/10 bg-white/[0.03] p-5 sm:p-7">
          {step === 1 ? (
            <>
              <Field label="Title" error={show(errors.title)} hint="Name the deliverable, for example the poster series for a jazz festival.">
                <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} placeholder="Design a logo for a neighborhood bakery" className={inputCls} />
              </Field>
              <div>
                <span className="mb-1.5 block text-sm font-bold">Category</span>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((c) => {
                    const Icon = colorway(c).icon
                    const active = category === c
                    return (
                      <button key={c} onClick={() => setCategory(c)} aria-pressed={active} className={clsx('inline-flex min-h-[44px] items-center gap-2 rounded-2xl px-4 text-sm font-bold', active ? 'text-ink' : 'bg-white/5')} style={active ? { background: colorway(c).chip } : undefined}>
                        <Icon size={16} /> {c}
                      </button>
                    )
                  })}
                </div>
              </div>
              <Field label="Task description" error={show(errors.brief)} hint="What should entries include? What does a winning entry look like?">
                <textarea value={brief} onChange={(e) => setBrief(e.target.value)} rows={7} placeholder="We need a logo and a one page style guide. It should feel warm and confident. Deliver SVG and PNG files…" className={clsx(inputCls, 'resize-y')} />
              </Field>
              <div>
                <span className="mb-1.5 block text-sm font-bold">Judging method</span>
                <div className="grid gap-2 sm:grid-cols-3">
                  {JUDGING_METHODS.map((m) => (
                    <button key={m.id} onClick={() => setMethod(m.id)} aria-pressed={method === m.id} className={clsx('rounded-2xl border p-3 text-left', method === m.id ? 'border-lime bg-lime/10' : 'border-white/10 hover:bg-white/5')}>
                      <div className="text-sm font-bold">{m.label}</div>
                      <div className="mt-1 text-xs text-mute">{m.hint}</div>
                    </button>
                  ))}
                </div>
              </div>
              <Field label="Judging criteria" hint="One per line, in plain words. For example: Clear and memorable (40%).">
                <textarea value={criteria} onChange={(e) => setCriteria(e.target.value)} rows={4} placeholder={'Memorable and distinct (40%)\nWorks at small sizes (30%)\nFollows the brief (30%)'} className={clsx(inputCls, 'resize-y')} />
              </Field>
              <Field label="Tags (optional)" hint="Comma separated. Up to five.">
                <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="logo, branding, vector" className={inputCls} />
              </Field>
              {show(sizeError) ? <p className="text-sm text-pink">{sizeError}</p> : null}
            </>
          ) : null}

          {step === 2 ? (
            <>
              <Field label="Prize pool (USDC)" error={show(errors.prize)} hint="Whole dollars, locked in escrow when you publish. Minimum $1.">
                <div className="relative">
                  <span className="score-num pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-2xl text-white/50">$</span>
                  <input value={prizeStr} onChange={(e) => setPrizeStr(e.target.value.replace(/\D/g, '').slice(0, 7))} inputMode="numeric" className={clsx(inputCls, 'score-num !min-h-[64px] pl-10 !text-3xl')} aria-label="Prize pool in USDC" />
                </div>
              </Field>
              <div className="flex flex-wrap gap-2">
                {[100, 500, 1000, 5000].map((v) => (
                  <button key={v} onClick={() => setPrizeStr(String(v))} className="min-h-[44px] rounded-full bg-white/5 px-4 text-sm font-bold hover:bg-white/10">${v.toLocaleString('en-US')}</button>
                ))}
              </div>
              <div>
                <span className="mb-1.5 block text-sm font-bold">Paid places</span>
                <div className="flex items-center gap-3">
                  <button onClick={() => setPlaces((p) => Math.max(1, p - 1))} disabled={places <= 1} aria-label="Fewer places" className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5 hover:bg-white/10 disabled:opacity-40"><Minus size={18} /></button>
                  <span className="score-num w-12 text-center text-4xl">{places}</span>
                  <button onClick={() => setPlaces((p) => Math.min(10, p + 1))} disabled={places >= 10} aria-label="More places" className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5 hover:bg-white/10 disabled:opacity-40"><Plus size={18} /></button>
                  <span className="text-sm text-mute">The split is shown on the right and on the bounty page.</span>
                </div>
              </div>
              <div>
                <span className="mb-1.5 block text-sm font-bold">Deadline</span>
                <div className="flex flex-wrap gap-2">
                  {DEADLINES.map((d) => (
                    <button key={d.label} onClick={() => { setPreset(d.ms); setCustom('') }} aria-pressed={preset === d.ms} className={clsx('min-h-[44px] rounded-full px-4 text-sm font-bold', preset === d.ms ? 'bg-lime text-ink' : 'bg-white/5 hover:bg-white/10')}>{d.label}</button>
                  ))}
                </div>
                <div className="mt-3">
                  <Field label="Or pick an exact time" error={show(errors.deadline)} hint="Deadlines are hard. Nobody can enter after this moment.">
                    <input type="datetime-local" value={custom} min={toLocalInput(Date.now() + MIN_LEAD_MS)} onChange={(e) => { setCustom(e.target.value); setPreset(null) }} className={inputCls} />
                  </Field>
                </div>
              </div>
            </>
          ) : null}

          {step === 3 ? (
            <>
              <div>
                <h2 className="font-display text-2xl font-bold">Fund and publish</h2>
                <p className="mt-1 text-sm text-mute">Two quick wallet steps. Your bounty only goes live after the prize is locked in escrow.</p>
              </div>
              <ol className="space-y-3">
                <FundStep n={1} title="Allow the escrow to hold your USDC" detail="Approves exactly the amount below. Skipped if you have already allowed it." state={phase === 'approving' ? 'active' : phase === 'creating' ? 'done' : 'idle'} />
                <FundStep n={2} title={`Lock ${usd0(total)} USDC and publish`} detail="The contract takes the prize and opens entries immediately." state={phase === 'creating' ? 'active' : 'idle'} />
              </ol>
              <div className="rounded-2xl border border-sun/50 bg-sun/10 p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle size={20} className="mt-0.5 shrink-0 text-sun" />
                  <div className="text-sm">
                    <p className="font-display text-base font-bold text-sun">Funding locks {usd0(total)} USDC in escrow</p>
                    <p className="mt-1 text-white/80">
                      Once you publish, the pool is held by the escrow contract and you cannot take it back. It is released to winners when you publish results, or when anyone settles 14 days after the deadline. You can only cancel for a refund while the bounty has no entries.
                    </p>
                  </div>
                </div>
                <label className="mt-4 flex min-h-[44px] cursor-pointer items-start gap-3 text-sm font-bold">
                  <input type="checkbox" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#C6FF3D]" />
                  I understand my prize pool will be locked in escrow.
                </label>
              </div>
              {error ? <p className="rounded-2xl bg-pink/10 p-3 text-sm text-pink" role="alert">{error}</p> : null}
              {!isConnected ? <p className="rounded-2xl bg-white/5 p-3 text-sm text-mute">Connect your wallet to fund this bounty.</p> : null}
              <Button size="lg" icon={busy ? undefined : Lock} loading={busy} disabled={(insufficient && isConnected) || !understood} className="w-full" onClick={() => void fund()}>
                {busy ? (phase === 'approving' ? 'Confirm the allowance in your wallet' : 'Confirm funding in your wallet') : isConnected ? `Fund ${usd0(total)} and publish` : 'Connect wallet to fund'}
              </Button>
              {insufficient && isConnected ? <p className="text-center text-xs text-pink">Not enough USDC yet. Use Get test USDC in the sidebar to top up.</p> : null}
            </>
          ) : null}

          <div className="flex items-center justify-between border-t border-white/10 pt-5">
            <Button variant="ghost" icon={ArrowLeft} disabled={step === 1 || busy} onClick={() => setStep((s) => Math.max(1, s - 1))}>Back</Button>
            {step < 3 ? <Button onClick={next}>Continue <ArrowRight size={17} /></Button> : null}
          </div>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <CreateSummary title={title} prize={prize} fee={fee} feeBps={feeBps} bps={bps} deadline={deadlineMs} balance={isConnected ? balance.value : undefined} />
        </aside>
      </div>
    </Page>
  )
}

function usd0(n: number) {
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })
}

function FundStep({ n, title, detail, state }: { n: number; title: string; detail: string; state: 'idle' | 'active' | 'done' }) {
  return (
    <li className={clsx('flex gap-3 rounded-2xl border p-4', state === 'active' ? 'border-lime bg-lime/10' : 'border-white/10')}>
      <span className={clsx('flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold', state === 'done' ? 'bg-lime text-ink' : 'bg-white/10')}>
        {state === 'done' ? <Check size={16} strokeWidth={3} /> : state === 'active' ? <Spinner /> : n}
      </span>
      <div>
        <div className="font-bold">{title}</div>
        <div className="text-sm text-mute">{detail}</div>
      </div>
    </li>
  )
}
