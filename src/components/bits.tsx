import { ExternalLink, Info, Lock, ShieldCheck, Trophy, Undo2, Ban, Hourglass, Check } from 'lucide-react'
import { motion } from 'framer-motion'
import clsx from 'clsx'
import { useCountUp, useFundingTx, useNow } from '@/hooks/data'
import { PHASE_COPY, STAGES, phaseOf, type Phase } from '@/lib/lifecycle'
import { addrUrl, ESCROW_ADDRESS, payoutAmounts, txUrl } from '@/lib/escrow'
import { ordinal, remaining, usd, countdownShort } from '@/lib/format'
import type { Bounty, PayoutRecord } from '@/lib/types'
import { Avatar } from './ui'
import { Link, paths } from '@/lib/router'

/** Prize amounts as scoreboard numbers. */
export function Prize({
  amount,
  size = 'md',
  count = false,
  className,
}: {
  amount: number
  size?: 'sm' | 'md' | 'lg' | 'xl'
  count?: boolean
  className?: string
}) {
  const animated = useCountUp(amount)
  const shown = count ? Math.round(animated) : amount
  const text = shown.toLocaleString('en-US', { maximumFractionDigits: amount % 1 ? 2 : 0, minimumFractionDigits: amount % 1 ? 2 : 0 })
  const sizes = { sm: 'text-xl', md: 'text-3xl', lg: 'text-5xl sm:text-6xl', xl: 'text-5xl sm:text-7xl lg:text-8xl' }
  return (
    <span className={clsx('score-num inline-flex items-baseline leading-none', sizes[size], className)}>
      <span className="mr-0.5 opacity-70">$</span>
      {text}
    </span>
  )
}

/** Live countdown. `boxes` is the big detail-page scoreboard; `tiles` is the compact card version. */
export function Countdown({
  deadline,
  variant = 'inline',
  className,
}: {
  deadline: number
  variant?: 'inline' | 'boxes' | 'tiles'
  className?: string
}) {
  const now = useNow()
  const r = remaining(deadline, now)
  const urgent = !r.over && r.total < 24 * 3_600_000
  const critical = !r.over && r.total < 3_600_000
  if (variant === 'boxes' || variant === 'tiles') {
    const all: [number, string][] = [
      [r.d, 'days'],
      [r.h, 'hrs'],
      [r.m, 'min'],
      [r.s, 'sec'],
    ]
    const cells = variant === 'tiles' && r.d === 0 ? all.slice(1) : all
    const big = variant === 'boxes'
    return (
      <div className={clsx('flex gap-1.5', big && 'gap-2', className)} role="timer" aria-label={r.over ? 'Closed' : countdownShort(deadline, now)}>
        {cells.map(([n, label]) => (
          <div
            key={label}
            className={clsx(
              'flex flex-1 flex-col items-center rounded-xl border',
              big ? 'min-w-0 rounded-2xl px-2 py-3' : 'min-w-[44px] px-1.5 py-1.5',
              variant === 'tiles' ? 'border-white/15 bg-black/35 backdrop-blur-sm' : urgent ? 'border-pink/40 bg-pink/10' : 'border-white/10 bg-white/5',
            )}
          >
            <span className={clsx('score-num', big ? 'text-3xl sm:text-4xl' : 'text-lg', label === 'sec' && critical && 'text-pink')}>
              {String(n).padStart(2, '0')}
            </span>
            <span className={clsx('font-bold uppercase tracking-widest text-white/60', big ? 'mt-1 text-[10px]' : 'text-[8px]')}>{label}</span>
          </div>
        ))}
      </div>
    )
  }
  return (
    <span className={clsx('tnum inline-flex items-center gap-1.5 font-bold', urgent && !r.over && 'text-tangerine', critical && 'text-pink', className)}>
      {critical ? <span className="h-1.5 w-1.5 animate-pulseDot rounded-full bg-pink" /> : null}
      {countdownShort(deadline, now)}
    </span>
  )
}

export function PhasePill({ phase, className }: { phase: Phase; className?: string }) {
  const c = PHASE_COPY[phase]
  return (
    <span className={clsx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider', c.cls, className)}>
      {c.dot ? <span className="h-1.5 w-1.5 animate-pulseDot rounded-full bg-ink" /> : null}
      {c.label}
    </span>
  )
}

/** Status pill that moves through Open, Closing Soon, Judging and Completed on its own as the clock runs. */
export function StatusPill({ bounty, className }: { bounty: Bounty; className?: string }) {
  const now = useNow()
  return <PhasePill phase={phaseOf(bounty, now)} className={className} />
}

export function LifecycleStepper({ bounty }: { bounty: Bounty }) {
  const now = useNow()
  const phase = phaseOf(bounty, now)
  if (phase === 'refunded' || phase === 'cancelled')
    return (
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-white/80">
        <b>{phase === 'refunded' ? 'Returned to host.' : 'Cancelled.'}</b>{' '}
        {phase === 'refunded' ? 'There were no eligible entries, so the prize pool went back to the host.' : 'The host cancelled before any entries came in and the pool was returned.'}
      </div>
    )
  const current = STAGES.findIndex((s) => s.id === phase)
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="Bounty progress">
      {STAGES.map((s, i) => {
        const done = i < current
        const active = i === current
        return (
          <li key={s.id} className="min-w-0">
            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
              <motion.div
                className={clsx('h-full rounded-full', active ? 'bg-lime' : 'bg-white')}
                initial={{ width: 0 }}
                animate={{ width: done || active ? '100%' : 0 }}
                transition={{ type: 'spring', stiffness: 120, damping: 20, delay: i * 0.08 }}
              />
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              {done ? <Check size={13} className="shrink-0 text-lime" strokeWidth={3} /> : active ? <span className="h-2 w-2 shrink-0 animate-pulseDot rounded-full bg-lime" /> : null}
              <span className={clsx('truncate text-[11px] font-bold uppercase tracking-wider sm:text-xs', active ? 'text-lime' : done ? 'text-white' : 'text-mute')}>{s.label}</span>
            </div>
            <p className={clsx('mt-0.5 hidden text-xs sm:block', active ? 'text-white/70' : 'text-mute')}>{s.hint}</p>
          </li>
        )
      })}
    </ol>
  )
}

const CONTRACT_LABEL = 'View the escrow contract on the explorer'

/** Small trust chip for cards. Green "Pool funded" only for a bounty with a real onchain funding transaction; sample bounties say so in yellow. */
export function EscrowChip({ bounty }: { bounty: Bounty }) {
  const now = useNow()
  const phase = phaseOf(bounty, now)
  const chain = bounty.source === 'chain'
  const fundingTx = useFundingTx(bounty)
  let label = chain ? 'Pool funded' : 'Sample bounty'
  if (chain) {
    if (phase === 'completed') label = 'Paid out'
    else if (phase === 'judging') label = 'Locked for judging'
    else if (phase === 'refunded' || phase === 'cancelled') label = 'Returned to host'
  }
  const Icon = !chain ? Info : phase === 'completed' ? Trophy : phase === 'refunded' || phase === 'cancelled' ? Undo2 : Lock
  const toFundingTx = chain && label === 'Pool funded' && fundingTx
  const href = toFundingTx ? txUrl(fundingTx) : addrUrl(ESCROW_ADDRESS)
  const hint = toFundingTx ? 'View the funding transaction on the explorer' : CONTRACT_LABEL
  const tone = !chain ? 'text-sun hover:text-sun/80' : label === 'Pool funded' ? 'text-lime' : 'text-white/65 hover:text-white'
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label}. ${hint}`}
      title={hint}
      className={clsx('relative z-10 -my-2.5 inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap py-2 text-[11px] font-bold uppercase tracking-wider hover:underline', tone)}
    >
      <Icon size={12} strokeWidth={2.8} /> {label}
      <ExternalLink size={10} className="opacity-60" />
    </a>
  )
}

export function EscrowBadge({ bounty, large = false }: { bounty: Bounty; large?: boolean }) {
  const now = useNow()
  const phase = phaseOf(bounty, now)
  const chain = bounty.source === 'chain'
  const fundingTx = useFundingTx(bounty)
  let Icon = chain ? ShieldCheck : Info
  let title = chain ? 'Pool funded' : 'Sample bounty'
  let sub = chain
    ? `${usd(bounty.prize)} USDC is locked in the escrow contract`
    : 'Example listing, not held in escrow. Bounties created on Gauntlet are held by the escrow contract.'
  let tone = chain ? 'border-lime/40 bg-lime/10 text-lime hover:bg-lime/15' : 'border-sun/40 bg-sun/10 text-sun hover:bg-sun/15'
  let funded = chain
  if (chain && phase === 'completed') {
    Icon = Trophy
    title = 'Paid out onchain'
    sub = 'The contract released the pool to the winners.'
    tone = 'border-white/30 bg-white/10 text-white hover:bg-white/15'
    funded = false
  } else if (chain && phase === 'refunded') {
    Icon = Undo2
    title = 'Returned to host'
    sub = 'No eligible entries, so the pool went back to the host.'
    tone = 'border-white/15 bg-white/5 text-white/80 hover:bg-white/10'
    funded = false
  } else if (chain && phase === 'cancelled') {
    Icon = Ban
    title = 'Cancelled'
    sub = 'Cancelled before any entries. The pool was returned.'
    tone = 'border-white/15 bg-white/5 text-white/80 hover:bg-white/10'
    funded = false
  } else if (chain && phase === 'judging') {
    Icon = Hourglass
    title = 'Locked while judging'
    sub = `${usd(bounty.prize)} USDC stays held until results are published`
    tone = 'border-sun/40 bg-sun/10 text-sun hover:bg-sun/15'
    funded = false
  }
  const toFundingTx = funded && fundingTx
  return (
    <a
      href={toFundingTx ? txUrl(fundingTx) : addrUrl(ESCROW_ADDRESS)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${title}. ${toFundingTx ? 'View the funding transaction on the explorer' : CONTRACT_LABEL}`}
      className={clsx('group flex items-start gap-3 rounded-2xl border p-3.5 transition active:scale-[0.99]', tone, large && 'p-4')}
    >
      <Icon size={large ? 26 : 22} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="font-display text-[15px] font-bold uppercase leading-tight tracking-wide">{title}</div>
        {sub ? <p className="mt-0.5 text-[13px] leading-snug text-white/70">{sub}</p> : null}
        <span className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold underline-offset-2 group-hover:underline">
          {toFundingTx ? 'View funding transaction' : 'View escrow contract'} <ExternalLink size={12} />
        </span>
      </div>
    </a>
  )
}

const MEDALS = ['#FFD23F', '#D5D9E4', '#E39A5A']

export function PayoutTable({ bounty, paid }: { bounty: Bounty; paid?: PayoutRecord[] }) {
  const amounts = payoutAmounts(bounty.prize, bounty.payoutBps)
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10">
      {bounty.payoutBps.map((bps, i) => {
        const p = paid?.find((x) => x.rank === i + 1)
        return (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24, delay: i * 0.05 }}
            className={clsx('flex items-center gap-3 px-4 py-3', i > 0 && 'border-t border-white/10', i === 0 && 'bg-white/[0.04]')}
          >
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold text-ink"
              style={{ background: MEDALS[i] ?? '#3A3558', color: i > 2 ? '#fff' : undefined }}
            >
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold">{ordinal(i + 1)} place</div>
              <div className="truncate text-xs text-mute">
                {p ? (
                  <Link to={paths.profile(p.maker)} className="hover:text-white">
                    {p.makerLabel}
                  </Link>
                ) : (
                  `${(bps / 100).toFixed(bps % 100 ? 1 : 0)}% of the pool`
                )}
              </div>
            </div>
            {p?.txHash ? (
              <a href={txUrl(p.txHash)} target="_blank" rel="noopener noreferrer" aria-label="View payout transaction" className="flex h-10 w-10 items-center justify-center text-mute hover:text-lime">
                <ExternalLink size={15} />
              </a>
            ) : null}
            <Prize amount={p?.amount ?? amounts[i]} size="sm" className={i === 0 ? 'text-lime' : ''} />
          </motion.div>
        )
      })}
      <div className="flex items-center justify-between border-t border-white/10 bg-white/[0.04] px-4 py-3 text-sm">
        <span className="font-bold">Total</span>
        <Prize amount={amounts.reduce((s, x) => s + x, 0)} size="sm" />
      </div>
    </div>
  )
}

export function MakerLink({ id, label, size = 28 }: { id: string; label: string; size?: number }) {
  return (
    <Link to={paths.profile(id)} className="inline-flex min-w-0 max-w-full items-center gap-2 font-bold hover:text-lime">
      <Avatar seed={id} label={label} size={size} />
      <span className="truncate">{label}</span>
    </Link>
  )
}
