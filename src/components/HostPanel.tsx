import { useMemo, useState } from 'react'
import { Trash2, Undo2 } from 'lucide-react'
import { useEscrow } from '@/hooks/useEscrow'
import { payoutAmounts, rankEntries } from '@/lib/escrow'
import { ordinal, scoreText, usd } from '@/lib/format'
import { runTx } from '@/lib/tx'
import type { Bounty, Entry } from '@/lib/types'
import { MakerLink } from './bits'
import { Button, Modal } from './ui'

/** Host scoring view: every entry with its score, a score input, and the publish step. */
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
    const ok = await runTx({ pending: 'Saving scores onchain…', success: 'Scores saved.' }, () =>
      escrow.scoreEntries(bounty.id, changes.map((c) => c.id), changes.map((c) => c.score)),
    )
    if (ok) setDraft({})
    setBusy(null)
  }
  const remove = async (id: number) => {
    setBusy('rm' + id)
    await runTx({ pending: 'Removing entry…', success: 'Entry removed.' }, () => escrow.disqualify(bounty.id, id))
    setRemoving(null)
    setBusy(null)
  }
  const publish = async () => {
    setBusy('final')
    const ok = await runTx({ pending: 'Publishing results and paying winners…', success: 'Results published. Winners paid.' }, () =>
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
    await runTx({ pending: 'Cancelling and returning the pool…', success: 'Bounty cancelled. Pool returned.' }, () => escrow.cancel(bounty.id))
    setBusy(null)
  }

  const payoutList = (
    <ul className="divide-y divide-edge rounded-lg border border-edge">
      {ranked.map((e, i) => (
        <li key={e.id} className="flex items-center justify-between px-3 py-2.5 text-sm">
          <span>{ordinal(i + 1)} · {e.makerLabel}</span>
          <span className="fig tnum">{usd(amounts[i])}</span>
        </li>
      ))}
    </ul>
  )

  const done = (
    <Modal open={paid} onClose={() => setPaid(false)} title="Winners paid">
      <p className="mb-3 text-sm text-mute">Paid by the contract in one transaction.</p>
      {payoutList}
      <Button className="mt-4 w-full" onClick={() => setPaid(false)}>Done</Button>
    </Modal>
  )

  if (settled) return done

  return (
    <section>
      <h2 className="t-section mb-3">Host controls</h2>
      {entries.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-edge bg-panel px-4 py-3">
          <p className="text-sm text-mute">No entries. You can cancel and get the pool back.</p>
          <Button size="sm" variant="outline" loading={busy === 'cancel'} onClick={() => void cancel()}>Cancel bounty</Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-edge bg-panel">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-edge text-left text-xs text-mute">
                <th className="py-2 pl-4 font-normal">Maker</th>
                <th className="py-2 text-right font-normal">Score</th>
                <th className="py-2 pl-3 pr-2 text-right font-normal">New score</th>
                <th className="w-12" />
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id} className="border-b border-edge/60">
                  <td className="max-w-0 py-2 pl-4 pr-2"><MakerLink id={e.maker} label={e.makerLabel} size={22} /></td>
                  {e.disqualified ? (
                    <td colSpan={3} className="py-2 pr-4 text-right text-xs text-pink">Removed</td>
                  ) : (
                    <>
                      <td className="fig tnum py-2 text-right text-base">{scoreText(e.score)}</td>
                      <td className="py-2 pl-3 pr-2 text-right">
                        <input
                          type="number"
                          inputMode="decimal"
                          min={0}
                          max={100}
                          step={0.1}
                          aria-label={`New score for ${e.makerLabel}`}
                          placeholder="0 to 100"
                          value={draft[e.id] ?? ''}
                          onChange={(ev) => setDraft((d) => ({ ...d, [e.id]: ev.target.value }))}
                          className="tnum h-10 w-24 rounded-lg border border-edge bg-ink px-2 text-right text-sm outline-none focus:border-lime/60 sm:h-9"
                        />
                      </td>
                      <td className="pr-2 text-right">
                        {!deadlinePassed ? (
                          removing === e.id ? (
                            <span className="inline-flex gap-1">
                              <Button size="sm" variant="danger" loading={busy === 'rm' + e.id} onClick={() => void remove(e.id)}>Remove</Button>
                              <Button size="sm" variant="ghost" icon={Undo2} onClick={() => setRemoving(null)} aria-label="Keep entry" />
                            </span>
                          ) : (
                            <button className="btn flex h-10 w-10 items-center justify-center rounded-lg text-mute hover:bg-white/[0.06] hover:text-white sm:h-8 sm:w-8" onClick={() => setRemoving(e.id)} aria-label={`Remove entry from ${e.makerLabel}`}>
                              <Trash2 size={14} />
                            </button>
                          )
                        ) : null}
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-end">
            {deadlinePassed && changes.length > 0 ? <span className="mr-auto text-xs text-sun">Save scores before publishing.</span> : null}
            <Button variant="outline" disabled={changes.length === 0} loading={busy === 'save'} onClick={() => void save()}>
              Save {changes.length > 0 ? `${changes.length} ` : ''}{changes.length === 1 ? 'score' : 'scores'}
            </Button>
            {deadlinePassed && active.length > 0 ? (
              <Button disabled={changes.length > 0} onClick={() => setConfirm(true)}>Publish results</Button>
            ) : null}
          </div>
        </div>
      )}

      {done}

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Publish results">
        <p className="mb-3 text-sm text-mute">The contract pays these makers now. This cannot be undone.</p>
        {payoutList}
        <Button className="mt-4 w-full" loading={busy === 'final'} onClick={() => void publish()}>Pay winners</Button>
      </Modal>
    </section>
  )
}
