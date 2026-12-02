import { AlertTriangle, Lock } from 'lucide-react'
import { payoutAmounts } from '@/lib/escrow'
import { fmtDate, ordinal, usd } from '@/lib/format'

const MEDALS = ['#FFD23F', '#D5D9E4', '#E39A5A']

export function CreateSummary({
  title,
  prize,
  fee,
  feeBps,
  bps,
  deadline,
  balance,
}: {
  title: string
  prize: number
  fee: number
  feeBps: number
  bps: number[]
  deadline: number | null
  balance?: number
}) {
  const total = prize + fee
  const amounts = payoutAmounts(prize, bps)
  const short = balance !== undefined && total > balance
  return (
    <div className="rounded-3xl border border-white/10 bg-panel p-5">
      <div className="text-xs font-bold uppercase tracking-[0.18em] text-mute">Live summary</div>
      <h3 className="mt-1 line-clamp-2 font-display text-xl font-bold leading-tight">{title.trim() || 'Your bounty title'}</h3>

      <div className="mt-4 space-y-2">
        {bps.map((b, i) => (
          <div key={i} className="flex items-center gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold" style={{ background: MEDALS[i] ?? '#2A2640', color: i < 3 ? '#0A0910' : '#fff' }}>
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex justify-between text-xs">
                <span className="font-bold">{ordinal(i + 1)} place</span>
                <span className="text-mute">{(b / 100).toFixed(b % 100 ? 1 : 0)}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-lime" style={{ width: `${b / 100}%` }} />
              </div>
            </div>
            <span className="score-num w-24 text-right text-sm">{usd(amounts[i], { cents: amounts[i] % 1 !== 0 })}</span>
          </div>
        ))}
      </div>

      <dl className="mt-5 space-y-2 border-t border-white/10 pt-4 text-sm">
        <div className="flex justify-between"><dt className="text-mute">Prize pool</dt><dd className="score-num">{usd(prize, { cents: true })}</dd></div>
        <div className="flex justify-between">
          <dt className="text-mute">Platform fee ({(feeBps / 100).toFixed(feeBps % 100 ? 2 : 0)}%)</dt>
          <dd className="score-num">{fee === 0 ? '$0.00' : usd(fee, { cents: true })}</dd>
        </div>
        <div className="flex items-center justify-between border-t border-white/10 pt-3 text-base">
          <dt className="flex items-center gap-1.5 font-bold"><Lock size={15} className="text-lime" /> Locked in escrow</dt>
          <dd className="score-num text-xl text-lime">{usd(total, { cents: true })}</dd>
        </div>
        <div className="flex justify-between text-xs text-mute">
          <dt>Closes</dt>
          <dd>{deadline ? fmtDate(deadline) : 'Pick a deadline'}</dd>
        </div>
      </dl>
      {short ? (
        <p className="mt-4 flex items-start gap-2 rounded-2xl bg-pink/10 p-3 text-xs text-pink">
          <AlertTriangle size={15} className="mt-0.5 shrink-0" />
          Your wallet holds {usd(balance ?? 0, { cents: true })} USDC. Use Get test USDC in the sidebar to top up.
        </p>
      ) : null}
      <p className="mt-4 text-xs text-mute">The fee is charged on top of the prize, so the full pool always reaches the winners. Unfilled places and rounding go back to you.</p>
    </div>
  )
}
