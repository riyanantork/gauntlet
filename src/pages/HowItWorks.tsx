import { Coins, ExternalLink, Gavel, Lock, Plus, Search, ShieldCheck, Trophy } from 'lucide-react'
import { Page } from '@/components/Layout'
import { Button } from '@/components/ui'
import { useFeeBps } from '@/hooks/data'
import { addrUrl, ESCROW_ADDRESS } from '@/lib/escrow'
import { navigate, paths } from '@/lib/router'

const STAGES = [
  { icon: Lock, color: 'text-lime', title: 'Open', body: 'The host describes the task, picks the prize and number of paid places, and sets a hard deadline. The pool is locked in escrow before the bounty appears.' },
  { icon: Search, color: 'text-tangerine', title: 'Closing Soon', body: 'In the final 24 hours the bounty is flagged so makers can get their work in. Countdowns tick down to the second.' },
  { icon: Gavel, color: 'text-sun', title: 'Judging', body: 'At the deadline entries lock. The host scores each entry from 0 to 100 and the leaderboard updates as scores land.' },
  { icon: Trophy, color: 'text-white', title: 'Completed', body: 'The host publishes results and the contract pays the top places in one transaction. The final leaderboard and payout record stay public.' },
]

const FAQ = [
  { q: 'Where does the prize money sit?', a: 'In the escrow contract on Arc Testnet. The host funds it up front and nobody, including the platform, can pull it out. It only moves to winners, or back to the host if there were no eligible entries.' },
  { q: 'What if the host never publishes results?', a: 'Fourteen days after the deadline anyone can settle the bounty. The contract ranks entries by the scores already posted and pays the winners.' },
  { q: 'How are ties and rankings decided?', a: 'Highest score first. If two entries tie, the earlier entry ranks higher. Every place is paid by the split shown on the bounty page.' },
  { q: 'Can a host remove entries?', a: 'Only before the deadline, and only to clear spam. Removed entries are listed openly on the bounty page.' },
  { q: 'Do makers pay to enter?', a: 'No. Entering is free apart from the small network fee, which is paid in USDC on Arc.' },
  { q: 'Which bounties are held by the contract?', a: 'Every bounty created through Create a Bounty is funded into the escrow contract and shows an Escrowed onchain badge. The featured bounties you see on the home page are curated examples from the Gauntlet team, and entries on them are stored on your device only.' },
]

export default function HowItWorks() {
  const fee = useFeeBps()
  return (
    <Page className="space-y-12">
      <header className="max-w-2xl">
        <h1 className="font-display text-4xl font-bold uppercase sm:text-6xl">How Gauntlet works</h1>
        <p className="mt-3 text-lg text-white/75">What gets locked, when entries close, how scores turn into payouts, and what happens if a host stops responding.</p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STAGES.map((s, i) => (
          <div key={s.title} className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
            <div className="flex items-center justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/5"><s.icon size={22} className={s.color} /></span>
              <span className="score-num text-3xl text-white/20">0{i + 1}</span>
            </div>
            <h2 className="mt-4 font-display text-xl font-bold">{s.title}</h2>
            <p className="mt-1 text-sm text-mute">{s.body}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-3xl border border-lime/30 bg-lime/[0.07] p-6">
          <ShieldCheck size={28} className="text-lime" />
          <h2 className="mt-3 font-display text-2xl font-bold">Trust, in the open</h2>
          <p className="mt-2 text-white/80">The escrow contract is public. Anyone can read it and check a pool or a payout on the explorer.</p>
          <a href={addrUrl(ESCROW_ADDRESS)} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 font-bold text-lime hover:underline">
            View the escrow contract <ExternalLink size={14} />
          </a>
        </div>
        <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6">
          <Coins size={28} className="text-sun" />
          <h2 className="mt-3 font-display text-2xl font-bold">The fee</h2>
          <p className="mt-2 text-white/80">
            The platform fee is <b className="text-white">{(fee / 100).toFixed(fee % 100 ? 2 : 0)}%</b> of the prize pool, charged on top so the full pool reaches the winners. It is shown in the summary before you fund anything, never hidden.
          </p>
        </div>
      </section>

      <section>
        <h2 className="mb-4 font-display text-3xl font-bold">Questions</h2>
        <div className="divide-y divide-white/10 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03]">
          {FAQ.map((f) => (
            <details key={f.q} className="group p-5">
              <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 font-display text-lg font-bold">
                {f.q}
                <Plus size={18} className="shrink-0 transition-transform group-open:rotate-45" />
              </summary>
              <p className="mt-2 max-w-2xl text-[15px] text-white/75">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button size="lg" icon={Search} onClick={() => navigate(paths.browse)}>Browse Bounties</Button>
        <Button size="lg" variant="pink" icon={Plus} onClick={() => navigate(paths.create)}>Create a Bounty</Button>
      </div>
    </Page>
  )
}
