import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Check, Copy, ExternalLink, Flag, Gavel, Medal, Trophy, UserX } from 'lucide-react'
import clsx from 'clsx'
import { toast } from 'sonner'
import { BountyCard } from '@/components/BountyCard'
import { EscrowChip, Prize } from '@/components/bits'
import { StateChip, entryState } from '@/components/EntryCard'
import { Page } from '@/components/Layout'
import { Avatar, Button, EmptyState } from '@/components/ui'
import { useWallet } from '@/hooks/walletContext'
import { useAppData } from '@/hooks/appDataContext'
import { useNow } from '@/hooks/data'
import { phaseOf } from '@/lib/lifecycle'
import { addrUrl } from '@/lib/escrow'
import { ordinal, scoreText, usd } from '@/lib/format'
import { Link, navigate, paths } from '@/lib/router'

type Tab = 'hosted' | 'entered' | 'won'

export default function Profile({ id }: { id: string }) {
  const { profile, isLoading } = useAppData()
  const { address } = useWallet()
  const [tab, setTab] = useState<Tab>('won')
  const now = useNow()
  const [copied, setCopied] = useState(false)
  const p = profile(id)
  const isMe = !!address && address.toLowerCase() === id.toLowerCase()
  const known = p.hosted.length + p.entered.length > 0
  const isWallet = id.startsWith('0x')

  const stats = [
    { icon: Gavel, label: 'Hosted', value: p.hosted.length },
    { icon: Flag, label: 'Entered', value: p.entered.length },
    { icon: Trophy, label: 'Won', value: p.wins.length },
  ]

  return (
    <Page className="space-y-8">
      <section className="relative overflow-hidden rounded-[32px] border border-white/10 bg-gradient-to-br from-violet/30 via-panel to-pink/20 p-6 sm:p-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <Avatar seed={id} label={p.label} size={88} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate font-display text-4xl font-bold sm:text-5xl">{p.label}</h1>
              {isMe ? <span className="rounded-full bg-lime px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-ink">You</span> : null}
            </div>
            {isWallet ? (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-mute">
                <span className="max-w-full truncate font-mono text-xs">{id}</span>
                <button
                  onClick={() => {
                    void navigator.clipboard.writeText(id)
                    setCopied(true)
                    toast.success('Address copied')
                    setTimeout(() => setCopied(false), 1500)
                  }}
                  aria-label="Copy address"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                >
                  {copied ? <Check size={14} className="text-lime" /> : <Copy size={14} />}
                </button>
                <a href={addrUrl(id)} target="_blank" rel="noopener noreferrer" aria-label="View on explorer" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20">
                  <ExternalLink size={14} />
                </a>
              </div>
            ) : (
              <p className="mt-2 text-sm text-mute">Maker profile</p>
            )}
          </div>
          <div className="sm:text-right">
            <div className="text-xs font-bold uppercase tracking-[0.2em] text-mute">Total USDC earned</div>
            <Prize amount={p.earned} size="lg" count className="text-lime" />
          </div>
        </div>
        <div className="mt-8 grid grid-cols-3 gap-3">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl bg-black/25 p-4">
              <s.icon size={18} className="text-lime" />
              <div className="score-num mt-2 text-3xl">{s.value}</div>
              <div className="text-xs font-bold uppercase tracking-widest text-mute">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {!isLoading && !known && !isMe ? (
        <EmptyState icon={UserX} title="Nothing on record yet" body="No hosted bounties, entries or wins are on record for this address yet." action={<Button onClick={() => navigate(paths.browse)}>Browse bounties</Button>} />
      ) : (
        <>
          <div className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1" role="tablist" aria-label="Profile sections">
            {([['hosted', 'Hosted', p.hosted.length], ['entered', 'Entered', p.entered.length], ['won', 'Won', p.wins.length]] as const).map(([t, label, n]) => (
              <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={clsx('relative min-h-[44px] shrink-0 rounded-full px-5 text-sm font-bold transition-colors', tab === t ? 'text-ink' : 'text-white/75 hover:text-white')}>
                {tab === t ? <motion.span layoutId="profile-tab" className="absolute inset-0 rounded-full bg-white" transition={{ type: 'spring', stiffness: 420, damping: 32 }} /> : null}
                <span className="relative flex items-center gap-1.5">
                  {label}
                  <span className={clsx('tnum rounded-full px-1.5 text-[11px]', tab === t ? 'bg-ink/10' : 'bg-white/10')}>{n}</span>
                </span>
              </button>
            ))}
          </div>

          {tab === 'won' ? (
            p.wins.length === 0 ? (
              <EmptyState icon={Medal} title="No wins yet" body={isMe ? 'Won bounties appear here with your final place and the USDC the contract paid out.' : 'No payouts have gone to this address yet.'} action={<Button onClick={() => navigate(paths.browse)}>Browse open bounties</Button>} />
            ) : (
              <ul className="space-y-3">
                {p.wins.map(({ bounty, payout }) => (
                  <li key={bounty.id}>
                    <div className="relative flex items-center gap-4 rounded-3xl border border-white/10 bg-white/[0.03] p-4 hover:border-lime/40">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sun font-display text-lg font-bold text-ink">{payout.rank}</span>
                      <div className="min-w-0 flex-1">
                        <Link to={paths.bounty(bounty.id)} className="block truncate font-bold after:absolute after:inset-0 after:content-['']">{bounty.title}</Link>
                        <div className="text-xs text-mute">{ordinal(payout.rank)} place · {bounty.category}</div>
                        <EscrowChip bounty={bounty} />
                      </div>
                      <Prize amount={payout.amount} size="md" className="text-lime" />
                      <ArrowRight size={16} className="text-mute" />
                    </div>
                  </li>
                ))}
              </ul>
            )
          ) : null}

          {tab === 'entered' ? (
            p.entered.length === 0 ? (
              <EmptyState icon={Flag} title="No entries yet" body={isMe ? 'Every bounty you enter is listed here with its stage, your score and your rank.' : 'This address has not submitted an entry yet.'} action={<Button onClick={() => navigate(paths.browse)}>Browse bounties</Button>} />
            ) : (
              <ul className="space-y-3">
                {p.entered.map(({ bounty, entry, rank, won }) => (
                  <li key={bounty.id}>
                    <div className="relative flex items-center gap-4 rounded-3xl border border-white/10 bg-white/[0.03] p-4 hover:border-lime/40">
                      <div className="min-w-0 flex-1">
                        <Link to={paths.bounty(bounty.id)} className="block truncate font-bold after:absolute after:inset-0 after:content-['']">{bounty.title}</Link>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-mute">
                          <StateChip state={entryState(entry, { finalized: phaseOf(bounty, now) === 'completed', won: !!won, judging: phaseOf(bounty, now) === 'judging' })} />
                          {rank && entry.score !== null ? <span>Rank {rank}</span> : null}
                          <EscrowChip bounty={bounty} />
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="score-num text-2xl">{scoreText(entry.score)}</div>
                        <div className="text-xs text-mute">{won ? usd(won.amount) : usd(bounty.prize) + ' pool'}</div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )
          ) : null}

          {tab === 'hosted' ? (
            p.hosted.length === 0 ? (
              <EmptyState icon={Gavel} title="No bounties hosted" body={isMe ? 'Bounties you host are listed here with their escrow status and entries. Create one to lock your first pool.' : 'This address has not hosted a bounty yet.'} action={isMe ? <Button onClick={() => navigate(paths.create)}>Create a bounty</Button> : undefined} />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {p.hosted.map((b, i) => (
                  <BountyCard key={b.id} bounty={b} index={i} />
                ))}
              </div>
            )
          ) : null}
        </>
      )}
    </Page>
  )
}
