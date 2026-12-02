import { SPLITS, payoutAmounts } from '@/lib/escrow'
import type { Bounty, Category, Entry, PayoutRecord } from '@/lib/types'

const H = 3_600_000
const D = 24 * H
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

const NOTES: Record<Category, string[]> = {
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

interface Def {
  n: number
  title: string
  cat: Category
  host: string
  prize: number
  places: number
  /** ms from now (negative = already closed) */
  due: number
  /** length of the competition window */
  span: number
  entries: number
  top: [string, number][]
  brief: string
  method: string
  criteria: string[]
  tags: string[]
  done?: boolean
}

function build(d: Def): Bounty {
  const r = rng(d.n * 7919)
  const deadline = deadlineFor(d.due, d.span)
  const createdAt = deadline - d.span
  const used = new Set(d.top.map(([h]) => h))
  const filler = POOL.filter((h) => !used.has(h)).sort(() => r() - 0.5)
  const handles = [...d.top.map(([h]) => h), ...filler].slice(0, d.entries)
  const scoredCount = d.done ? d.entries : Math.round(d.entries * 0.45)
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

const defs: Def[] = [
  {
    n: 1, title: 'Build a 60-second browser arcade game', cat: 'Games', host: 'Arcade Alley', prize: 5000, places: 3,
    due: 5 * D + 4 * H, span: 12 * D, entries: 31,
    top: [['pixelwren', 934], ['kiln.dev', 912], ['neonloaf', 887], ['orbitcat', 861]],
    brief: 'Ship a complete arcade game that plays start to finish in about sixty seconds. It must run in a normal desktop or mobile browser with no install, have a clear score, and make people want to hit restart. Use any engine or none at all.',
    method: 'Host scores every entry', criteria: ['Fun and replay value (40%)', 'Polish: feel, sound and visuals (30%)', 'Works on mobile and desktop (20%)', 'Originality of the core idea (10%)'], tags: ['browser', 'arcade', 'solo'],
  },
  {
    n: 2, title: 'Rebrand a neighborhood coffee roaster', cat: 'Design', host: 'Fieldnote Roasters', prize: 3500, places: 3,
    due: 2 * D + 9 * H, span: 10 * D, entries: 22,
    top: [['saffron', 921], ['aurelia', 903], ['hexbloom', 872]],
    brief: 'We roast small batches for four cafes and our look has not changed in ten years. Deliver a logo, a color palette, a bag label and a one-page brand guide. We want warm, confident and a little playful, never hipster-gray.',
    method: 'Scored against a rubric', criteria: ['Distinct and memorable logo (35%)', 'Works on a bag, a cup and a sign (30%)', 'Clarity of the brand guide (20%)', 'Feels like us (15%)'], tags: ['branding', 'packaging', 'logo'],
  },
  {
    n: 3, title: 'Write the launch story for a stablecoin payments app', cat: 'Writing', host: 'Ledgerline', prize: 1800, places: 2,
    due: 9 * H + 20 * 60_000, span: 7 * D, entries: 17,
    top: [['quillfish', 944], ['tamsin_k', 901]],
    brief: 'Write a 600 to 900 word launch story that explains why instant dollar payments matter to a freelancer in Lagos and a shop owner in Lisbon. No jargon, no hype, one clear scene at the top. Publishable as is.',
    method: 'Host scores every entry', criteria: ['Strong opening scene (30%)', 'Plain language, zero jargon (30%)', 'Accuracy and honesty (20%)', 'Voice and rhythm (20%)'], tags: ['launch', 'storytelling', 'fintech'],
  },
  {
    n: 4, title: 'Clean and geocode 40,000 messy street addresses', cat: 'Data', host: 'Metro Open Data Collective', prize: 7500, places: 4,
    due: 6 * D, span: 14 * D, entries: 14,
    top: [['ravi.codes', 958], ['mintcircuit', 931], ['deltawave', 904]],
    brief: 'We have a public records table of 40,000 free-text addresses with typos, missing unit numbers and mixed formats. Return a cleaned file with normalized fields and coordinates, plus a short report on what you could not resolve. Scored on a hidden hand-checked sample.',
    method: 'Measured against a benchmark', criteria: ['Match rate on the hidden sample (60%)', 'Correct handling of unresolvable rows (20%)', 'Reproducible pipeline (20%)'], tags: ['geocoding', 'cleaning', 'public data'],
  },
  {
    n: 5, title: 'Fastest open-source CSV to Parquet converter in Rust', cat: 'Coding', host: 'Columnar Labs', prize: 12000, places: 5,
    due: 11 * D, span: 21 * D, entries: 26,
    top: [['bramble', 971], ['kiln.dev', 949], ['yuki.dev', 936], ['cobalt_ash', 902]],
    brief: 'Write a command line tool that converts large CSV files to Parquet as fast as possible on a laptop. It must stream, use bounded memory, and infer types sensibly. We benchmark on three public datasets from 1 GB to 20 GB. MIT or Apache licensed.',
    method: 'Measured against a benchmark', criteria: ['Throughput on the benchmark set (50%)', 'Memory ceiling (20%)', 'Type inference correctness (20%)', 'Docs and tests (10%)'], tags: ['rust', 'performance', 'open source'],
  },
  {
    n: 6, title: 'Design a 40-card deckbuilder starter set', cat: 'Games', host: 'Tabletop Tinkers', prize: 2500, places: 3,
    due: 3 * H + 45 * 60_000, span: 9 * D, entries: 19,
    top: [['mothra', 918], ['paperkite', 889], ['zinnia', 861]],
    brief: 'Design forty balanced cards for a roguelike deckbuilder: attacks, blocks, scaling cards and a few weird ones. Include a one-page balance note explaining your costs and any combos you want players to find.',
    method: 'Scored against a rubric', criteria: ['Balance and clear costs (40%)', 'Interesting combos (30%)', 'Theme and card text (20%)', 'Balance note quality (10%)'], tags: ['card game', 'balance', 'systems'],
  },
  {
    n: 7, title: 'Motion logo sting for a podcast network', cat: 'Design', host: 'Static Hours Audio', prize: 1200, places: 2,
    due: 1 * D + 2 * H, span: 6 * D, entries: 28,
    top: [['lumenfox', 927], ['glitchgarden', 896]],
    brief: 'Animate our logo in a five second sting that works before every episode. Deliver MP4 and a transparent version. It should feel punchy, not corporate, and land cleanly on a downbeat.',
    method: 'Host scores every entry', criteria: ['Timing and rhythm (40%)', 'Craft and smoothness (30%)', 'Fits the brand (30%)'], tags: ['motion', 'logo', 'audio'],
  },
  {
    n: 8, title: 'Fix accessibility bugs in an open-source calendar', cat: 'Coding', host: 'Openday Project', prize: 4000, places: 3,
    due: 14 * H, span: 10 * D, entries: 12,
    top: [['osprey_h', 949], ['jules_ng', 917], ['tinyrobot', 884]],
    brief: 'Our calendar fails keyboard navigation, screen reader labels and color contrast in the month view. Send a pull request that fixes the ten issues listed in the tracker and does not break existing tests.',
    method: 'Measured against a benchmark', criteria: ['Issues fixed and verified (60%)', 'No regressions (25%)', 'Code quality (15%)'], tags: ['a11y', 'typescript', 'open source'],
  },
  {
    n: 9, title: 'The 800-word email people actually read', cat: 'Writing', host: 'Northbeam Studio', prize: 900, places: 1,
    due: 22 * H, span: 5 * D, entries: 33,
    top: [['bitterlemon', 912], ['cinderella_dev', 881], ['fennec', 860]],
    brief: 'Write a product launch email for a new budgeting app, 800 words or fewer. It has to earn the open, deliver a single clear call to action and sound like a person. Include three subject line options.',
    method: 'Host scores every entry', criteria: ['Subject line and opening (30%)', 'Clarity of the offer (30%)', 'Voice (25%)', 'One clear call to action (15%)'], tags: ['email', 'copy', 'launch'],
  },
  {
    n: 10, title: 'Forecast next quarter\'s city transit ridership', cat: 'Data', host: 'Civic Futures Lab', prize: 20000, places: 5,
    due: 17 * D, span: 28 * D, entries: 24,
    top: [['deltawave', 962], ['ravi.codes', 947], ['halcyon', 925], ['mintcircuit', 903]],
    brief: 'Using three years of public daily ridership, weather and event data, forecast daily ridership for the next ninety days across five routes. Forecasts are scored on a held-out period. Show your uncertainty, not just a line.',
    method: 'Measured against a benchmark', criteria: ['Forecast error on held-out data (60%)', 'Calibrated uncertainty ranges (25%)', 'Clarity of write-up (15%)'], tags: ['forecasting', 'time series', 'transit'],
  },
  {
    n: 11, title: 'Procedural dungeon generator for a pixel RPG', cat: 'Games', host: 'Moonlit Games', prize: 15000, places: 5,
    due: 20 * D, span: 30 * D, entries: 29,
    top: [['wafflebyte', 955], ['pixelwren', 941], ['brinecraft', 918], ['sunnyvale', 890]],
    brief: 'Make a dungeon generator that produces fun, fair, never-identical floors for a top-down pixel RPG. Rooms should have purpose, keys and locks must be solvable, and difficulty should ramp. Deliver the generator and a playable demo.',
    method: 'Scored against a rubric', criteria: ['Solvability and fairness (35%)', 'Variety across seeds (30%)', 'Pacing and difficulty ramp (20%)', 'Code clarity (15%)'], tags: ['procedural', 'roguelike', 'tools'],
  },
  {
    n: 12, title: 'A 48-glyph icon set for a budgeting app', cat: 'Design', host: 'Pocketwise', prize: 2200, places: 3,
    due: 7 * H + 30 * 60_000, span: 8 * D, entries: 36,
    top: [['aurelia', 931], ['saffron', 909], ['zinnia', 880]],
    brief: 'Design a consistent set of 48 glyphs for spending categories like groceries, rent, transit and pets. Deliver as SVG on a 24px grid with one regular and one bold weight. Consistency beats cleverness.',
    method: 'Scored against a rubric', criteria: ['Consistency across the set (40%)', 'Legibility at 16px (30%)', 'Craft of the SVG (20%)', 'Personality (10%)'], tags: ['icons', 'svg', 'systems'],
  },
  {
    n: 23, title: 'Write a 90-second explainer script for a savings app', cat: 'Writing', host: 'Pocketwise', prize: 1400, places: 2,
    due: 5 * H + 10 * 60_000, span: 6 * D, entries: 21,
    top: [['fennec', 903], ['tamsin_k', 881], ['quillfish', 862]],
    brief: 'Write a 90 second voiceover script that explains round-up savings to someone who has never saved before. Friendly, concrete and funny at least once. Include a suggested shot list in one line per scene.',
    method: 'Host scores every entry', criteria: ['Clarity for a first-timer (40%)', 'Voice and humor (30%)', 'Shot list usefulness (30%)'], tags: ['script', 'video', 'explainer'],
  },
  {
    n: 24, title: 'Build a tiny command palette component', cat: 'Coding', host: 'Openday Project', prize: 2600, places: 3,
    due: 2 * D + 6 * H, span: 9 * D, entries: 18,
    top: [['osprey_h', 938], ['jules_ng', 911], ['mintcircuit', 884]],
    brief: 'Ship a keyboard-first command palette for React in under 6 KB gzipped. Fuzzy search, nested commands, full screen reader support and zero runtime dependencies. We merge the winner into our design system.',
    method: 'Measured against a benchmark', criteria: ['Bundle size (30%)', 'Accessibility audit (30%)', 'Search quality (25%)', 'API design (15%)'], tags: ['react', 'a11y', 'ui'],
  },
  {
    n: 13, title: 'Gas-golfed token vesting contract', cat: 'Coding', host: 'Vestry Labs', prize: 6000, places: 3,
    due: -4 * D, span: 14 * D, entries: 21, done: true,
    top: [['kiln.dev', 968], ['bramble', 951], ['cobalt_ash', 927]],
    brief: 'Write the cheapest correct linear vesting contract with a cliff, revocation and a clean event trail. Scored on gas for a fixed test script and on passing the full hidden test suite.',
    method: 'Measured against a benchmark', criteria: ['Gas on the test script (50%)', 'Hidden test suite (40%)', 'Readability (10%)'], tags: ['solidity', 'gas', 'vesting'],
  },
  {
    n: 14, title: 'Rewrite our terms of service in plain English', cat: 'Writing', host: 'Hearth Insurance', prize: 1500, places: 2,
    due: -9 * D, span: 10 * D, entries: 25, done: true,
    top: [['tamsin_k', 957], ['quillfish', 930]],
    brief: 'Take our 6,000 word terms of service and rewrite them so a normal person can read them in ten minutes without losing legal meaning. Our lawyers will review the winner.',
    method: 'Host scores every entry', criteria: ['Readability (40%)', 'Legal meaning preserved (40%)', 'Structure (20%)'], tags: ['plain language', 'legal', 'editing'],
  },
  {
    n: 15, title: 'Poster series for a city jazz festival', cat: 'Design', host: 'Riverside Jazz Week', prize: 4500, places: 3,
    due: -2 * D, span: 12 * D, entries: 31, done: true,
    top: [['lumenfox', 949], ['aurelia', 922], ['glitchgarden', 901]],
    brief: 'Create a three poster series for the festival: one main, two supporting. Print ready, 18 by 24 inches, bold enough to read from across the street, and flexible enough to become a social tile.',
    method: 'Host scores every entry', criteria: ['Impact from a distance (40%)', 'Series cohesion (30%)', 'Print readiness (20%)', 'Originality (10%)'], tags: ['poster', 'print', 'event'],
  },
  {
    n: 16, title: 'Label 10,000 product photos for a resale marketplace', cat: 'Data', host: 'Thriftloop', prize: 3000, places: 3,
    due: -12 * D, span: 14 * D, entries: 18, done: true,
    top: [['mintcircuit', 972], ['halcyon', 944], ['ravi.codes', 920]],
    brief: 'Tag each of 10,000 photos with category, color and condition from our taxonomy. Scored for agreement with a gold labeled sample of 500 images. Models, humans or a mix are all fair game.',
    method: 'Measured against a benchmark', criteria: ['Agreement with gold labels (70%)', 'Consistency on edge cases (20%)', 'Documentation (10%)'], tags: ['labeling', 'vision', 'marketplace'],
  },
  {
    n: 17, title: 'A puzzle game for phones in under 5 MB', cat: 'Games', host: 'Tiny Bytes Studio', prize: 8000, places: 4,
    due: -16 * D, span: 21 * D, entries: 22, done: true,
    top: [['sunnyvale', 962], ['wafflebyte', 940], ['paperkite', 915], ['pixelwren', 889]],
    brief: 'Make a puzzle game that installs under 5 MB and is satisfying in the first thirty seconds. At least thirty levels, a gentle difficulty curve, and no ads or timers.',
    method: 'Scored against a rubric', criteria: ['First thirty seconds (30%)', 'Level design (30%)', 'Polish (25%)', 'Size discipline (15%)'], tags: ['mobile', 'puzzle', 'small'],
  },
  {
    n: 18, title: 'Real-time collaborative cursors demo', cat: 'Coding', host: 'Syncwave', prize: 2000, places: 2,
    due: -20 * D, span: 10 * D, entries: 16, done: true,
    top: [['yuki.dev', 951], ['osprey_h', 922]],
    brief: 'Build a small web demo where many people see each other\'s cursors and selections in real time, smoothly, even on a flaky connection. Open source the code with a short architecture note.',
    method: 'Host scores every entry', criteria: ['Smoothness under bad networks (40%)', 'Code quality (30%)', 'Architecture note (30%)'], tags: ['realtime', 'crdt', 'web'],
  },
  {
    n: 19, title: 'Name and tagline for a climate fintech', cat: 'Writing', host: 'Evergreen Capital', prize: 1100, places: 2,
    due: -6 * D, span: 7 * D, entries: 38, done: true,
    top: [['fennec', 936], ['bitterlemon', 912]],
    brief: 'Give our new savings product a name, a tagline and a 50 word description. Memorable, easy to say out loud, and not another leaf pun. Include a short rationale.',
    method: 'Host scores every entry', criteria: ['Memorability (40%)', 'Fit with the product (30%)', 'Say-it-out-loud test (30%)'], tags: ['naming', 'branding', 'climate'],
  },
  {
    n: 20, title: 'Zero-knowledge sudoku verifier', cat: 'Coding', host: 'Proofworks', prize: 9000, places: 4,
    due: -25 * D, span: 21 * D, entries: 15, done: true,
    top: [['cobalt_ash', 964], ['kiln.dev', 938], ['bramble', 911], ['deltawave', 880]],
    brief: 'Build a circuit and verifier that proves a sudoku solution is valid without revealing it. Smaller proofs and faster verification win. Include a short explainer for newcomers.',
    method: 'Measured against a benchmark', criteria: ['Proof size and verify time (50%)', 'Soundness (30%)', 'Explainer (20%)'], tags: ['zk', 'circuits', 'education'],
  },
  {
    n: 21, title: 'Illustrate a children\'s book about saving money', cat: 'Design', host: 'Penny & Pine Press', prize: 2800, places: 3,
    due: -8 * D, span: 14 * D, entries: 20, done: true,
    top: [['zinnia', 944], ['saffron', 918], ['hexbloom', 893]],
    brief: 'Illustrate six spreads for a picture book about a fox who learns to save for a kite. Warm, expressive, and readable by a four year old. Characters must stay consistent across pages.',
    method: 'Host scores every entry', criteria: ['Character consistency (35%)', 'Warmth and expression (35%)', 'Composition (30%)'], tags: ['illustration', 'children', 'book'],
  },
  {
    n: 22, title: 'Predict which listings sell in seven days', cat: 'Data', host: 'Thriftloop', prize: 5200, places: 3,
    due: -18 * D, span: 21 * D, entries: 27, done: true,
    top: [['halcyon', 966], ['deltawave', 941], ['ravi.codes', 918]],
    brief: 'Given listing text, photos metadata and price history, predict whether an item sells within seven days. Scored by AUC on a held-out month. Leakage gets you disqualified.',
    method: 'Measured against a benchmark', criteria: ['AUC on held-out month (70%)', 'Leakage audit (20%)', 'Write-up (10%)'], tags: ['classification', 'marketplace', 'tabular'],
  },
]

export const SAMPLE_BOUNTIES: Bounty[] = defs.map(build)

export const SAMPLE_BY_ID = new Map(SAMPLE_BOUNTIES.map((b) => [b.id, b]))
