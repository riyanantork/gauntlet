import { SPLITS, payoutAmounts } from '@/lib/escrow'
import type { Bounty, Entry, PayoutRecord } from '@/lib/types'
import { DONE_DEFS } from './catalogDone'
import { MAKERS } from './makers'
import { OPEN_DEFS } from './catalogOpen'
import type { Def } from './catalogTypes'

const NOW = Date.now()
/** Fixed reference point so deadlines stay put across reloads. Open bounties start a fresh round when theirs passes. */
const ANCHOR = Date.UTC(2026, 11, 2, 16, 45)

function deadlineFor(due: number, span: number): number {
  if (due <= 0) return ANCHOR + due
  const first = ANCHOR + due
  if (first > NOW) return first
  return first + Math.ceil((NOW - first) / span + 1e-9) * span
}

const POOL = MAKERS

const NOTES: Record<Def['cat'], string[]> = {
  Games: [
    'Built on a tiny custom engine, playable in the browser. I tuned the difficulty curve over three playtests with friends.',
    'Went for a one-more-try loop with a short combo system. Controls work on touch and keyboard.',
    'Everything is procedural, including the sound. Source is linked so you can read how the scoring works.',
    'The first thirty seconds teach the whole game with no text. Check the second level for the twist.',
    'I cut a boss fight at the last minute to keep the build under the size limit. The notes explain what is missing.',
    'Tested on a four-year-old Android phone. Frame rate holds at 60 until the final wave.',
  ],
  Design: [
    'Pushed a bold system with three weights and a limited palette. Includes a one-page usage guide.',
    'Leaned into hand-cut shapes so it still feels human at small sizes. Exports attached as vector and PNG.',
    'Designed mobile first, then scaled up. Every layer is named so your team can edit it without guessing.',
    'I made two directions and kept the quieter one. The loud one is in the folder if you want to compare.',
    'Checked every color pair against WCAG AA and listed the ratios on the last frame.',
    'Printed a test sheet at actual size before sending. Scans of the proof are attached.',
  ],
  Writing: [
    'Led with one concrete moment and kept every sentence working. Word count verified at the end.',
    'Read it aloud twice and cut a third of the first draft. Tone matches the brief examples.',
    'Wrote three openings and kept the one that earned the second paragraph.',
    'I interviewed two people who do this job for a living and used one of their sentences, with permission.',
    'The ending changed after a friend said she did not believe the last line. It is better now.',
    'All figures in the piece are sourced; the list is at the bottom, outside the word count.',
  ],
  Data: [
    'Pipeline is reproducible from a single command. Validation notebook and error analysis are included.',
    'Used a two stage approach with a manual review pass on the lowest confidence rows.',
    'Documented every assumption and shipped the cleaned set plus a changelog of what was removed.',
    'Held out 15 percent before touching the data. The gap between my validation and your score should be small.',
    'About 2 percent of rows are flagged as unresolvable instead of guessed. The list is in a separate file.',
    'Ran the full set twice with different seeds; results agree to the third decimal.',
  ],
  Coding: [
    'Benchmarks included, with flamegraphs. Tests cover the edge cases from the brief plus a few extra.',
    'Kept the API small and documented. Passes the full test suite and runs clean under the linter.',
    'Focused on readability first, then profiled the hot path. Notes on tradeoffs are in the README.',
    'The interesting bug was a race in cleanup. There is a regression test named after it.',
    'Zero dependencies. If that is a problem, the README lists what I would swap in.',
    'Commit history is clean on purpose so you can follow how the approach changed.',
  ],
}

const LINK_LABELS: Record<Def['cat'], [string, string]> = {
  Games: ['Playable build', 'Source and notes'],
  Design: ['Prototype', 'Files and spec'],
  Writing: ['Final draft', 'Sources'],
  Data: ['Results file', 'Method write-up'],
  Coding: ['Repository', 'Benchmark report'],
}

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function build(d: Def): Bounty {
  const r = rng(d.n * 7919)
  const deadline = deadlineFor(d.due, d.span)
  const createdAt = deadline - d.span
  const used = new Set(d.top.map(([h]) => h))
  const filler = POOL.filter((h) => !used.has(h)).sort(() => r() - 0.5)
  const base = [...d.top.map(([h]) => h), ...filler]
  const handles = base.slice(0, d.entries)
  const judging = !d.done && d.due <= 0
  const scoredCount = d.done ? d.entries : Math.round(d.entries * (judging ? 0.75 : 0.45))
  const floor = Math.max(300, (d.top[d.top.length - 1]?.[1] ?? 700) - 40)
  const entries: Entry[] = handles.map((h, i) => {
    const explicit = d.top[i]
    const score = explicit ? explicit[1] : Math.max(120, Math.round(floor - (i - d.top.length + 1) * (8 + r() * 14) - r() * 30))
    const end = Math.min(NOW, deadline)
    const submittedAt = Math.round(createdAt + (end - createdAt) * (0.08 + 0.9 * r()))
    const notes = NOTES[d.cat]
    return {
      id: i + 1,
      maker: '@' + h,
      makerLabel: '@' + h,
      submittedAt,
      score: i < d.top.length || i < scoredCount ? score : null,
      disqualified: false,
      content: {
        links: [
          { label: LINK_LABELS[d.cat][0], url: `https://example.com/${h.replace(/[^a-z0-9]/g, '')}/entry-${d.n}` },
          { label: LINK_LABELS[d.cat][1], url: `https://example.com/${h.replace(/[^a-z0-9]/g, '')}/notes-${d.n}` },
        ],
        files: i % 3 === 0 ? [{ name: `${h.replace(/[^a-z0-9]/g, '')}-submission.zip`, size: 1_200_000 + Math.round(r() * 8_000_000), sha256: '' }] : [],
        note: notes[(i * 5 + d.n) % notes.length],
      },
    }
  })
  const bps = SPLITS[d.places]
  let payouts: PayoutRecord[] | undefined
  if (d.done) {
    const ranked = [...entries].sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || a.id - b.id)
    const shares = payoutAmounts(d.prize, bps)
    payouts = bps.map((_, i) => ({
      rank: i + 1,
      maker: ranked[i].maker,
      makerLabel: ranked[i].makerLabel,
      entryId: ranked[i].id,
      amount: shares[i],
    }))
  }
  return {
    id: 's' + d.n,
    source: 'sample',
    title: d.title,
    category: d.cat,
    brief: d.brief,
    judgingMethod: d.method,
    criteria: d.criteria,
    tags: d.tags,
    host: d.host,
    hostLabel: d.host,
    prize: d.prize,
    fee: 0,
    places: d.places,
    payoutBps: bps,
    deadline,
    createdAt,
    entryCount: entries.length,
    status: d.done ? 'finalized' : 'open',
    entries,
    payouts,
  }
}

export const SAMPLE_BOUNTIES: Bounty[] = [...OPEN_DEFS, ...DONE_DEFS].map(build)

export const SAMPLE_BY_ID = new Map(SAMPLE_BOUNTIES.map((b) => [b.id, b]))
