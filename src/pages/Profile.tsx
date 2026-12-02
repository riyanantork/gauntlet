import { useState } from 'react'
import { Check, Copy, ExternalLink } from 'lucide-react'
import clsx from 'clsx'
import { toast } from 'sonner'
import { EscrowChip, PhasePill, Prize } from '@/components/bits'
import { StateChip, entryState } from '@/components/EntryCard'
import { Page } from '@/components/Layout'
import { Avatar, Button, EmptyState } from '@/components/ui'
import { useAppData } from '@/hooks/appDataContext'
import { useNow } from '@/hooks/data'
import { useWallet } from '@/hooks/walletContext'
import { addrUrl, txUrl } from '@/lib/escrow'
import { fmtDate, ordinal, scoreText, usd } from '@/lib/format'
import { phaseOf } from '@/lib/lifecycle'
import { Link, navigate, paths } from '@/lib/router'
import type { Bounty } from '@/lib/types'

type Tab = 'hosted' | 'entered' | 'won'

const th = 'py-2 font-normal'
const wrap = 'overflow-x-auto rounded-xl border border-edge bg-panel'

function BountyLink({ bounty }: { bounty: Bounty }) {
  return (
    <>
      <Link to={paths.bounty(bounty.id)} className="block max-w-[22rem] truncate hover:text-lime">{bounty.title}</Link>
      <EscrowChip bounty={bounty} />
    </>
  )
}

export default function Profile({ id }: { id: string }) {
  const { profile, isLoading } = useAppData()
  const { address } = useWallet()
  const now = useNow()
  const [picked, setPicked] = useState<Tab | null>(null)
  const [copied, setCopied] = useState(false)
  const p = profile(id)
  const isMe = !!address && address.toLowerCase() === id.toLowerCase()
  const known = p.hosted.length + p.entered.length > 0
  const tab: Tab = picked ?? (p.wins.length ? 'won' : p.entered.length ? 'entered' : p.hosted.length ? 'hosted' : 'won')
  const tabs: [Tab, string, number][] = [['hosted', 'Hosted', p.hosted.length], ['entered', 'Entered', p.entered.length], ['won', 'Won', p.wins.length]]

  return (
    <Page className="space-y-8">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar seed={id} label={p.label} size={44} />
          <div className="min-w-0">
            <h1 className="t-page truncate">
              {p.label} {isMe ? <span className="ml-1 text-xs font-normal text-lime">You</span> : null}
            </h1>
            {p.isWallet ? (
              <div className="mt-0.5 flex items-center gap-1 text-xs text-mute">
                <span className="max-w-[12rem] truncate font-mono sm:max-w-none">{id}</span>
                <button
                  onClick={() => {
                    void navigator.clipboard.writeText(id)
                    setCopied(true)
                    toast.success('Address copied')
                    setTimeout(() => setCopied(false), 1500)
                  }}
                  aria-label="Copy address"
                  className="btn flex h-8 w-8 items-center justify-center rounded-md hover:text-white"
                >
                  {copied ? <Check size={13} className="text-lime" /> : <Copy size={13} />}
                </button>
                <a href={addrUrl(id)} target="_blank" rel="noopener noreferrer" aria-label="View on explorer" className="btn flex h-8 w-8 items-center justify-center rounded-md hover:text-white">
                  <ExternalLink size={13} />
                </a>
              </div>
            ) : null}
          </div>
        </div>
        <div className="sm:text-right">
          <div className="t-label">Total earned</div>
          <Prize amount={p.earned} size="xl" />
        </div>
      </header>

      {!isLoading && !known && !isMe ? (
        <EmptyState title="Nothing on record for this address." action={<Button onClick={() => navigate(paths.browse)}>Browse bounties</Button>} />
      ) : (
        <div>
          <div className="no-scrollbar flex gap-1 overflow-x-auto border-b border-edge" role="tablist" aria-label="Profile sections">
            {tabs.map(([t, label, n]) => (
              <button key={t} role="tab" aria-selected={tab === t} onClick={() => setPicked(t)} className={clsx('btn -mb-px inline-flex min-h-[44px] shrink-0 items-center gap-1.5 border-b-2 px-3 text-sm', tab === t ? 'border-lime text-white' : 'border-transparent text-mute hover:text-white')}>
                {label} <span className="tnum text-xs text-mute">{n}</span>
              </button>
            ))}
          </div>

          <div className="mt-5">
            {tab === 'won' ? (
              p.wins.length === 0 ? (
                <EmptyState title={isMe ? 'No payouts to this wallet yet.' : 'No payouts to this address yet.'} action={<Button onClick={() => navigate(paths.browse)}>Browse bounties</Button>} />
              ) : (
                <div className={wrap}>
                  <table className="w-full min-w-[34rem] text-sm">
                    <thead>
                      <tr className="border-b border-edge text-left text-xs text-mute">
                        <th className={clsx(th, 'pl-4')}>Bounty</th>
                        <th className={th}>Place</th>
                        <th className={th}>Paid</th>
                        <th className={clsx(th, 'text-right')}>Amount</th>
                        <th className="w-10" />
                      </tr>
                    </thead>
                    <tbody>
                      {p.wins.map(({ bounty, payout }) => (
                        <tr key={bounty.id} className="row-hover border-b border-edge/60">
                          <td className="py-2.5 pl-4 pr-3"><BountyLink bounty={bounty} /></td>
                          <td className="py-2.5 text-mute">{ordinal(payout.rank)}</td>
                          <td className="tnum py-2.5 text-mute">{fmtDate(bounty.deadline).split(',')[0]}</td>
                          <td className="fig tnum py-2.5 text-right text-base">{usd(payout.amount, { cents: !Number.isInteger(payout.amount) })}</td>
                          <td className="pr-3 text-right">
                            {payout.txHash ? (
                              <a href={txUrl(payout.txHash)} target="_blank" rel="noopener noreferrer" aria-label="View payout transaction" className="inline-flex h-8 w-8 items-center justify-center text-mute hover:text-white"><ExternalLink size={13} /></a>
                            ) : null}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td className="py-3 pl-4 text-mute" colSpan={3}>Total earned</td>
                        <td className="fig tnum py-3 text-right text-base text-lime">{usd(p.earned, { cents: !Number.isInteger(p.earned) })}</td>
                        <td />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )
            ) : null}

            {tab === 'entered' ? (
              p.entered.length === 0 ? (
                <EmptyState title="No entries yet." action={<Button onClick={() => navigate(paths.browse)}>Browse bounties</Button>} />
              ) : (
                <div className={wrap}>
                  <table className="w-full min-w-[36rem] text-sm">
                    <thead>
                      <tr className="border-b border-edge text-left text-xs text-mute">
                        <th className={clsx(th, 'pl-4')}>Bounty</th>
                        <th className={th}>Status</th>
                        <th className={clsx(th, 'text-right')}>Rank</th>
                        <th className={clsx(th, 'text-right')}>Score</th>
                        <th className={clsx(th, 'pr-4 text-right')}>Payout</th>
                      </tr>
                    </thead>
                    <tbody>
                      {p.entered.map(({ bounty, entry, rank, won }) => (
                        <tr key={bounty.id} className="row-hover border-b border-edge/60">
                          <td className="py-2.5 pl-4 pr-3"><BountyLink bounty={bounty} /></td>
                          <td className="py-2.5">
                            <StateChip state={entryState(entry, { finalized: phaseOf(bounty, now) === 'completed', won: !!won, judging: phaseOf(bounty, now) === 'judging' })} />
                          </td>
                          <td className="tnum py-2.5 text-right text-mute">{rank && entry.score !== null ? rank : '–'}</td>
                          <td className="fig tnum py-2.5 text-right text-base">{scoreText(entry.score)}</td>
                          <td className={clsx('fig tnum py-2.5 pr-4 text-right text-base', won ? 'text-lime' : 'text-mute')}>{won ? usd(won.amount) : '–'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : null}

            {tab === 'hosted' ? (
              p.hosted.length === 0 ? (
                <EmptyState title="No bounties hosted yet." action={isMe ? <Button onClick={() => navigate(paths.create)}>Create bounty</Button> : undefined} />
              ) : (
                <div className={wrap}>
                  <table className="w-full min-w-[36rem] text-sm">
                    <thead>
                      <tr className="border-b border-edge text-left text-xs text-mute">
                        <th className={clsx(th, 'pl-4')}>Bounty</th>
                        <th className={th}>Stage</th>
                        <th className={clsx(th, 'text-right')}>Entries</th>
                        <th className={clsx(th, 'text-right')}>Pool</th>
                      </tr>
                    </thead>
                    <tbody>
                      {p.hosted.map((b) => (
                        <tr key={b.id} className="row-hover border-b border-edge/60">
                          <td className="py-2.5 pl-4 pr-3"><BountyLink bounty={b} /></td>
                          <td className="py-2.5"><PhasePill phase={phaseOf(b, now)} /></td>
                          <td className="tnum py-2.5 text-right text-mute">{b.entryCount}</td>
                          <td className="fig tnum py-2.5 text-right text-base">{usd(b.prize)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : null}
          </div>
        </div>
      )}
    </Page>
  )
}
