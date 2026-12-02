import { useMemo, useState } from 'react'
import { Gavel, PartyPopper, Save, Trash2, Undo2 } from 'lucide-react'
import { Confetti } from './Confetti'
import { useEscrow } from '@/hooks/useEscrow'
import { payoutAmounts, rankEntries } from '@/lib/escrow'
import { ordinal, usd } from '@/lib/format'
import { runTx } from '@/lib/tx'
import type { Bounty, Entry } from '@/lib/types'
import { MakerLink } from './bits'
import { Button, Modal } from './ui'

export function HostPanel({ bounty, entries, deadlinePassed, settled }: { bounty: Bounty; entries: Entry[]; deadlinePassed: boolean; settled: boolean }) {
  const escrow = useEscrow()
  const [draft, setDraft] = useState<Record<number, string>>({})
  const [busy, setBusy] = useState<string | null>(null)
  const [confirm, setConfirm] = useState(false)
  const [removing, setRemoving] = useState<number | null>(null)
  const [paid, setPaid] = useState(false)

  const active = entries.filter((e) => !e.disqualified)
  const changes = useMemo(() => {
    const out: { id: number; score: number }[] = []
    for (const e of active) {
      const raw = draft[e.id]
      if (raw === undefined || raw === '') continue
      const n = Math.round(Number(raw) * 10)
      if (Number.isFinite(n) && n >= 0 && n <= 1000 && n !== e.score) out.push({ id: e.id, score: n })
    }
    return out
  }, [active, draft])

  const ranked = rankEntries([...entries]).slice(0, Math.min(bounty.places, active.length))
  const amounts = payoutAmounts(bounty.prize, bounty.payoutBps)

  const save = async () => {
    setBusy('save')
    const ok = await runTx({ pending: 'Saving scores onchain…', success: 'Scores saved. The leaderboard is updating.' }, () =>
      escrow.scoreEntries(bounty.id, changes.map((c) => c.id), changes.map((c) => c.score)),
    )
    if (ok) setDraft({})
    setBusy(null)
  }
  const remove = async (id: number) => {
    setBusy('rm' + id)
    await runTx({ pending: 'Removing entry…', success: 'Entry removed and its slot freed.' }, () => escrow.disqualify(bounty.id, id))
    setRemoving(null)
    setBusy(null)
  }
  const publish = async () => {
    setBusy('final')
    const ok = await runTx({ pending: 'Publishing results and paying winners…', success: 'Results are final. Winners have been paid.' }, () =>
      escrow.finalize(bounty.id, ranked.map((e) => e.id)),
    )
    if (ok) {
      setConfirm(false)
      setPaid(true)
    }
    setBusy(null)
  }
  const cancel = async () => {
    setBusy('cancel')
    await runTx({ pending: 'Cancelling and returning your pool…', success: 'Bounty cancelled. Your USDC is back in your wallet.' }, () => escrow.cancel(bounty.id))
    setBusy(null)
  }

  const celebration = (
    <>
      <Confetti run={paid} />
      <Modal open={paid} onClose={() => setPaid(false)} title="Winners paid">
        <div className="text-center">
          <PartyPopper size={44} className="mx-auto text-lime" />
          <p className="mt-3 font-display text-2xl font-bold">Results are final</p>
          <p className="mt-1 text-sm text-mute">The contract paid every winner in the same transaction.</p>
        </div>
        <ul className="mt-5 space-y-2">
          {ranked.map((e, i) => (
            <li key={e.id} className="flex items-center justify-between rounded-2xl bg-white/5 px-3 py-2.5 text-sm">
              <span><b>{ordinal(i + 1)}</b> · {e.makerLabel}</span>
              <b className="score-num text-lime">{usd(amounts[i])}</b>
            </li>
          ))}
        </ul>
        <Button className="mt-5 w-full" onClick={() => setPaid(false)}>See the final results</Button>
      </Modal>

    </>
  )

  if (settled) return celebration

  return (
    <section className="rounded-3xl border border-violet/40 bg-violet/[0.08] p-5">
      <div className="mb-1 flex items-center gap-2 font-display text-xl font-bold">
        <Gavel size={20} className="text-violet" /> Host controls
      </div>
      <p className="mb-4 text-sm text-white/70">
        {deadlinePassed
          ? 'The deadline has passed. Finish scoring, then publish results to pay the winners.'
          : 'Score entries as they come in. Scores appear on the public leaderboard right away.'}
      </p>

      {entries.length === 0 ? (
        <p className="rounded-2xl bg-white/5 p-4 text-sm text-mute">No entries yet. You can cancel for a full refund of the prize pool while there are none.</p>
      ) : (
        <ul className="space-y-2">
          {entries.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-ink/50 p-3">
              <div className="min-w-0 flex-1">
                <MakerLink id={e.maker} label={e.makerLabel} size={26} />
              </div>
              {e.disqualified ? (
                <span className="text-xs font-bold uppercase text-pink">Removed</span>
              ) : (
                <>
                  <label className="flex items-center gap-2 text-xs text-mute">
                    Score
                    <input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={100}
                      step={0.1}
                      placeholder={e.score === null ? '0 to 100' : (e.score / 10).toFixed(1)}
                      value={draft[e.id] ?? ''}
                      onChange={(ev) => setDraft((d) => ({ ...d, [e.id]: ev.target.value }))}
                      className="min-h-[44px] w-24 rounded-xl border border-white/10 bg-ink px-3 text-right font-bold text-white outline-none focus:border-lime/70"
                    />
                  </label>
                  {!deadlinePassed ? (
                    removing === e.id ? (
                      <div className="flex gap-1">
                        <Button size="sm" variant="danger" loading={busy === 'rm' + e.id} onClick={() => void remove(e.id)}>Confirm</Button>
                        <Button size="sm" variant="ghost" icon={Undo2} onClick={() => setRemoving(null)} aria-label="Keep entry" />
                      </div>
                    ) : (
                      <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setRemoving(e.id)} aria-label={`Remove entry from ${e.makerLabel}`} />
                    )
                  ) : null}
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        {entries.length > 0 ? (
          <Button icon={Save} variant="violet" disabled={changes.length === 0} loading={busy === 'save'} onClick={() => void save()}>
            Save {changes.length > 0 ? `${changes.length} score${changes.length > 1 ? 's' : ''}` : 'scores'}
          </Button>
        ) : (
          <Button variant="outline" loading={busy === 'cancel'} onClick={() => void cancel()}>Cancel bounty and refund pool</Button>
        )}
        {deadlinePassed && active.length > 0 ? (
          <Button icon={Gavel} disabled={changes.length > 0} onClick={() => setConfirm(true)}>
            Publish results and pay winners
          </Button>
        ) : null}
      </div>
      {deadlinePassed && changes.length > 0 ? <p className="mt-2 text-xs text-sun">Save your scores before publishing results.</p> : null}

      {celebration}

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Publish final results">
        <p className="mb-4 text-sm text-mute">The contract pays these makers immediately and cannot be undone. Any unclaimed share goes back to you.</p>
        <ul className="mb-5 space-y-2">
          {ranked.map((e, i) => (
            <li key={e.id} className="flex items-center justify-between rounded-2xl bg-white/5 px-3 py-2.5 text-sm">
              <span><b>{ordinal(i + 1)}</b> · {e.makerLabel}</span>
              <b className="score-num text-lime">{usd(amounts[i])}</b>
            </li>
          ))}
        </ul>
        <Button className="w-full" loading={busy === 'final'} onClick={() => void publish()}>Confirm and pay out</Button>
      </Modal>
    </section>
  )
}
