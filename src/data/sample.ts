import { SPLITS, payoutAmounts } from '@/lib/escrow'
import type { Bounty, Entry, PayoutRecord } from '@/lib/types'
import { DONE_DEFS } from './catalogDone'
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

const POOL = [
  'pixelwren', 'kiln.dev', 'marlowe', 'ottobytes', 'sunnyvale', 'neonloaf', 'quillfish', 'tamsin_k', 'hexbloom',
  'ravi.codes', 'duskmoth', 'lumenfox', 'bitterlemon', 'jules_ng', 'orbitcat', 'mothra', 'paperkite', 'zinnia',
  'cobalt_ash', 'nova_pete', 'glitchgarden', 'tinyrobot', 'saffron', 'yuki.dev', 'brinecraft', 'mintcircuit',
  'fennec', 'aurelia', 'deltawave', 'plumber_joe', 'halcyon', 'bramble', 'osprey_h', 'cinderella_dev', 'wafflebyte',
]

const NOTES: Record<Def['cat'], string[]> = {
  Games: [
    'Built with a tiny custom engine. Playable in the browser, no install. Tuned the difficulty curve over three playtests.',
    'Went for a one-more-try loop with a short combo system. Controls work on touch and keyboard.',
    'Everything is procedural, including the sound. Source is linked so you can read how the scoring works.',
  ],
  Design: [
    'Pushed a bold system with three weights and a limited palette. Includes a one-page usage guide.',
    'Leaned into hand-cut shapes so it still feels human at small sizes. Exports attached as vector and PNG.',
    'Designed mobile first, then scaled up. Every file is named and grouped so it is ready to ship.',
  ],
  Writing: [
    'Led with one concrete moment and kept every sentence working. Word count verified at the end.',
    'Read it aloud twice and cut a third of the first draft. Tone matches the brief examples.',
    'Wrote three openings and kept the one that earned the second paragraph.',
  ],
  Data: [
    'Pipeline is reproducible from a single command. Validation notebook and error analysis are included.',
    'Used a two stage approach with a manual review pass on the lowest confidence rows.',
    'Documented every assumption and shipped the cleaned set plus a changelog of what was removed.',
  ],
  Coding: [
    'Benchmarks included, with flamegraphs. Tests cover the edge cases from the brief plus a few extra.',
    'Kept the API small and documented. Passes the full test suite and runs clean under the linter.',
    'Focused on readability first, then profiled the hot path. Notes on tradeoffs are in the README.',
  ],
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
  const handles = Array.from({ length: d.entries }, (_, i) => (i < base.length ? base[i] : `${base[i % base.length]}${Math.floor(i / base.length) + 1}`))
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
          { label: 'Live demo', url: `https://example.com/${h.replace(/[^a-z0-9]/g, '')}/entry-${d.n}` },
          { label: 'Source and notes', url: `https://example.com/${h.replace(/[^a-z0-9]/g, '')}/notes-${d.n}` },
        ],
        files: i % 3 === 0 ? [{ name: `${h.replace(/[^a-z0-9]/g, '')}-submission.zip`, size: 1_200_000 + Math.round(r() * 8_000_000), sha256: '' }] : [],
        note: notes[(i + d.n) % notes.length],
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
