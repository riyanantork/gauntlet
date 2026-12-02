import { ExternalLink, Lock } from 'lucide-react'
import clsx from 'clsx'
import { useNow } from '@/hooks/data'
import { ESCROW_ADDRESS, addrUrl, payoutAmounts, txUrl } from '@/lib/escrow'
import { ordinal, remaining, usd } from '@/lib/format'
import { PHASE_COPY, STAGES, phaseOf, type Phase } from '@/lib/lifecycle'
import { Link, paths } from '@/lib/router'
import type { Bounty, PayoutRecord } from '@/lib/types'
import { Avatar } from './ui'

const PRIZE_SIZES = {
  sm: 'text-base',
  md: 'text-xl',
  lg: 'text-2xl',
  xl: 'text-4xl sm:text-5xl',
} as const

/** Prize amounts are the loudest figure on any screen. */
export function Prize({ amount, size = 'md', className }: { amount: number; size?: keyof typeof PRIZE_SIZES; className?: string; count?: boolean }) {
  return <span className={clsx('fig', PRIZE_SIZES[size], className)}>{usd(amount)}</span>
}

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * Every countdown in the app renders from the bounty's own deadline and the shared one second clock,
 * so two views of the same bounty always agree.
 */
export function Countdown({
  deadline,
  variant = 'inline',
  className,
}: {
  deadline: number
  variant?: 'inline' | 'block' | 'tiles' | 'boxes'
  className?: string
}) {
  const now = useNow()
  const r = remaining(deadline, now)
  const tone = r.over ? 'text-mute' : r.total < 3_600_000 ? 'text-pink' : r.total < 86_400_000 ? 'text-sun' : 'text-white'
  if (r.over) return <span className={clsx('fig text-mute', className)}>Closed</span>
  if (variant === 'inline') {
    return (
      <span className={clsx('fig tnum', tone, className)} aria-label="Time left">
        {r.d > 0 ? `${r.d}d ` : ''}
        {pad(r.h)}h {pad(r.m)}m {pad(r.s)}s
      </span>
    )
  }
  const cells: [number, string][] = [[r.d, 'days'], [r.h, 'hrs'], [r.m, 'min'], [r.s, 'sec']]
  return (
    <div className={clsx('inline-flex items-stretch divide-x divide-edge rounded-lg border border-edge', className)} aria-label="Time left" role="timer">
      {cells.map(([v, label]) => (
        <div key={label} className="flex min-w-[3.25rem] flex-col items-center px-2.5 py-1.5">
          <span className={clsx('fig text-xl', tone)}>{pad(v)}</span>
          <span className="text-[10px] uppercase tracking-wider text-mute">{label}</span>
        </div>
      ))}
    </div>
  )
}

const DOT: Record<Phase, string> = {
  open: 'bg-lime',
  closing: 'bg-sun animate-pulseDot',
  judging: 'bg-white/70',
  completed: 'bg-white/30',
  refunded: 'bg-white/30',
  cancelled: 'bg-white/30',
}

export function PhasePill({ phase, className }: { phase: Phase; className?: string }) {
  return (
    <span className={clsx('inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-white/80', className)}>
      <span className={clsx('h-1.5 w-1.5 rounded-full', DOT[phase])} />
      {PHASE_COPY[phase].label}
    </span>
  )
}

export function StatusPill({ bounty, className }: { bounty: Bounty; className?: string }) {
  const now = useNow()
  return <PhasePill phase={phaseOf(bounty, now)} className={className} />
}

export function LifecycleStepper({ bounty }: { bounty: Bounty }) {
  const now = useNow()
  const phase = phaseOf(bounty, now)
  const idx = phase === 'refunded' || phase === 'cancelled' ? -1 : STAGES.findIndex((s) => s.id === phase)
  return (
    <ol className="flex items-center gap-2 text-xs" aria-label="Bounty stages">
      {STAGES.map((s, i) => {
        const active = i === idx
        const done = idx > i || idx === 3
        return (
          <li key={s.id} className="flex flex-1 items-center gap-2" aria-current={active ? 'step' : undefined}>
            <span className={clsx('h-1.5 w-1.5 shrink-0 rounded-full', active ? 'bg-lime' : done ? 'bg-white/60' : 'bg-white/15')} />
            <span className={clsx('whitespace-nowrap', active ? 'font-medium text-white' : done ? 'text-white/60' : 'text-mute')}>{s.label}</span>
            {i < STAGES.length - 1 ? <span className={clsx('h-px flex-1', done ? 'bg-white/30' : 'bg-edge')} /> : null}
          </li>
        )
      })}
    </ol>
  )
}

const CONTRACT = 'View the escrow contract on the explorer'

function escrowLabel(bounty: Bounty, phase: Phase): string {
  if (phase === 'completed') return 'Paid out'
  if (phase === 'judging') return 'Held for judging'
  if (phase === 'refunded' || phase === 'cancelled') return 'Returned to host'
  return bounty.source === 'chain' ? 'Escrowed onchain' : 'Pool funded'
}

/** Inline trust marker for cards and rows. Opens the escrow contract on the explorer. */
export function EscrowChip({ bounty }: { bounty: Bounty }) {
  const now = useNow()
  const label = escrowLabel(bounty, phaseOf(bounty, now))
  return (
    <a
      href={addrUrl(ESCROW_ADDRESS)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label}. ${CONTRACT}`}
      title={CONTRACT}
      className={clsx(
        'relative z-10 inline-flex min-h-[28px] items-center gap-1 whitespace-nowrap text-xs hover:text-white',
        bounty.source === 'chain' ? 'text-lime' : 'text-mute',
      )}
    >
      <Lock size={11} strokeWidth={2.4} />
      {label}
      <ExternalLink size={10} className="opacity-60" />
    </a>
  )
}

export function EscrowBadge({ bounty }: { bounty: Bounty; large?: boolean }) {
  const now = useNow()
  const phase = phaseOf(bounty, now)
  const label = escrowLabel(bounty, phase)
  const sub = bounty.source === 'chain' ? `${usd(bounty.prize)} USDC held by the contract` : `${usd(bounty.prize)} USDC committed by the host`
  return (
    <a
      href={addrUrl(ESCROW_ADDRESS)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label}. ${CONTRACT}`}
      className="btn flex items-center gap-3 rounded-xl border border-edge bg-panel p-3 hover:border-white/20"
    >
      <Lock size={16} className={bounty.source === 'chain' ? 'text-lime' : 'text-mute'} />
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium">{label}</div>
        <div className="text-xs text-mute">{sub}</div>
      </div>
      <ExternalLink size={14} className="shrink-0 text-mute" />
    </a>
  )
}

const RANK_LABEL = (i: number) => ordinal(i + 1)

/** Every paid place, its share and amount. Amounts always add up to the pool. */
export function PayoutTable({ bounty, paid }: { bounty: Bounty; paid?: PayoutRecord[] }) {
  const amounts = payoutAmounts(bounty.prize, bounty.payoutBps)
  const total = amounts.reduce((s, a) => s + a, 0)
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-edge text-left text-xs text-mute">
          <th className="py-2 pr-2 font-normal">Place</th>
          <th className="py-2 text-right font-normal">Share</th>
          <th className="py-2 text-right font-normal">Amount</th>
          {paid ? <th className="py-2 pl-3 font-normal">Paid to</th> : null}
        </tr>
      </thead>
      <tbody>
        {amounts.map((a, i) => {
          const p = paid?.find((x) => x.rank === i + 1)
          return (
            <tr key={i} className="border-b border-edge/60">
              <td className="py-2.5 pr-2">{RANK_LABEL(i)}</td>
              <td className="tnum py-2.5 text-right text-mute">{(bounty.payoutBps[i] / 100).toFixed(bounty.payoutBps[i] % 100 ? 1 : 0)}%</td>
              <td className="fig tnum py-2.5 text-right text-base">{usd(a, { cents: !Number.isInteger(a) })}</td>
              {paid ? (
                <td className="max-w-[9rem] truncate py-2.5 pl-3">
                  {p ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Link to={paths.profile(p.maker)} className="truncate hover:text-lime">{p.makerLabel}</Link>
                      {p.txHash ? (
                        <a href={txUrl(p.txHash)} target="_blank" rel="noopener noreferrer" aria-label="View payout transaction" className="text-mute hover:text-white">
                          <ExternalLink size={12} />
                        </a>
                      ) : null}
                    </span>
                  ) : (
                    <span className="text-mute">Unclaimed</span>
                  )}
                </td>
              ) : null}
            </tr>
          )
        })}
      </tbody>
      <tfoot>
        <tr>
          <td className="py-2.5 text-mute">Total</td>
          <td className="tnum py-2.5 text-right text-mute">100%</td>
          <td className="fig tnum py-2.5 text-right text-base">{usd(total, { cents: !Number.isInteger(total) })}</td>
          {paid ? <td /> : null}
        </tr>
      </tfoot>
    </table>
  )
}

export function MakerLink({ id, label, size = 24 }: { id: string; label: string; size?: number }) {
  return (
    <Link to={paths.profile(id)} className="inline-flex min-w-0 items-center gap-2 hover:text-lime">
      <Avatar seed={id} label={label} size={size} />
      <span className="truncate">{label}</span>
    </Link>
  )
}
