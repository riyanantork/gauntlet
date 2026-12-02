import { payoutAmounts } from '@/lib/escrow'
import { fmtDate, ordinal, usd } from '@/lib/format'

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
    <div className="rounded-xl border border-edge bg-panel p-4">
      <h3 className="line-clamp-2 text-sm font-medium">{title.trim() || 'Untitled bounty'}</h3>
      <table className="mt-3 w-full text-sm">
        <thead>
          <tr className="border-b border-edge text-left text-xs text-mute">
            <th className="py-1.5 font-normal">Place</th>
            <th className="py-1.5 text-right font-normal">Share</th>
            <th className="py-1.5 text-right font-normal">Amount</th>
          </tr>
        </thead>
        <tbody>
          {bps.map((b, i) => (
            <tr key={i} className="border-b border-edge/60">
              <td className="py-2">{ordinal(i + 1)}</td>
              <td className="tnum py-2 text-right text-mute">{(b / 100).toFixed(b % 100 ? 1 : 0)}%</td>
              <td className="fig tnum py-2 text-right text-base">{usd(amounts[i], { cents: amounts[i] % 1 !== 0 })}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="mt-3 space-y-1.5 text-sm">
        <div className="flex justify-between"><dt className="text-mute">Prize pool</dt><dd className="fig tnum">{usd(prize, { cents: true })}</dd></div>
        <div className="flex justify-between"><dt className="text-mute">Platform fee ({(feeBps / 100).toFixed(feeBps % 100 ? 2 : 0)}%)</dt><dd className="fig tnum">{usd(fee, { cents: true })}</dd></div>
        <div className="flex items-baseline justify-between border-t border-edge pt-2.5"><dt>Locked in escrow</dt><dd className="fig tnum text-xl text-lime">{usd(total, { cents: true })}</dd></div>
        <div className="flex justify-between text-xs text-mute"><dt>Closes</dt><dd>{deadline ? fmtDate(deadline) : 'Pick a deadline'}</dd></div>
      </dl>
      {short ? <p className="mt-3 text-xs text-pink">Wallet holds {usd(balance ?? 0, { cents: true })}. Use Get test USDC in the sidebar.</p> : null}
    </div>
  )
}
