import { D, type Def } from './catalogTypes'

/** Finished bounties with published results. Different sizes, places and field sizes on purpose. */
export const DONE_DEFS: Def[] = [
  {
    n: 30, title: 'Packaging for a loose-leaf tea subscription', cat: 'Design', host: 'Steepbox', prize: 3300, places: 3,
    due: -1 * D - 3 * 3_600_000, span: 12 * D, entries: 18, done: true,
    top: [['saffron', 951], ['aurelia', 918], ['zinnia', 880]],
    brief: 'A mailer box, six pouch labels and an unboxing card for a monthly tea subscription. It has to ship flat and feel like a gift without a ribbon.',
    method: 'Host scores every entry', criteria: ['Shelf and doorstep impact', 'Ships flat', 'Label system scales to new blends'], tags: ['packaging', 'subscription'],
  },
  {
    n: 31, title: 'Fastest JSON diff for 100 MB files', cat: 'Coding', host: 'Deltalake Systems', prize: 8200, places: 5,
    due: -3 * D - 5 * 3_600_000, span: 16 * D, entries: 21, done: true,
    top: [['kiln.dev', 972], ['bramble', 951], ['cobalt_ash', 933], ['osprey_h', 889], ['yuki.dev', 861]],
    brief: 'Produce a structural diff of two JSON files up to 100 MB in under two seconds on a laptop, with moves detected rather than reported as delete plus add. Library form, permissive license.',
    method: 'Measured against a benchmark', criteria: ['Wall-clock time on the benchmark set', 'Move detection accuracy', 'Peak memory'], tags: ['json', 'performance', 'library'],
  },
  {
    n: 32, title: 'Impute missing values in a hospital wait-time set', cat: 'Data', host: 'Northfield Health Trust', prize: 990, places: 2,
    due: -5 * D - 2 * 3_600_000, span: 9 * D, entries: 9, done: true,
    top: [['halcyon', 937], ['ravi.codes', 906]],
    brief: 'Eleven percent of the wait-time readings are missing in clumps. Fill them in and show the error on rows we hid from you. No peeking at the test mask.',
    method: 'Measured against a benchmark', criteria: ['Error on hidden rows', 'Honest uncertainty'], tags: ['imputation', 'healthcare'],
  },
  {
    n: 33, title: 'Ten names for a soil-moisture sensor', cat: 'Writing', host: 'Rootwise', prize: 540, places: 1,
    due: -6 * D - 8 * 3_600_000, span: 6 * D, entries: 47, done: true,
    top: [['bitterlemon', 948], ['quillfish', 921], ['fennec', 903]],
    brief: 'Give us ten possible names for a solar-powered soil sensor that costs $19. One-word names that are easy to spell on a phone. Add a one-line reason beside each.',
    method: 'Host scores every entry', criteria: ['Easy to say and spell', 'Not already taken', 'The reason sells it'], tags: ['naming', 'hardware'],
  },
  {
    n: 34, title: 'Onboarding emails for a language-learning app', cat: 'Writing', host: 'Parlo', prize: 2250, places: 2,
    due: -9 * D - 4 * 3_600_000, span: 12 * D, entries: 33, done: true,
    top: [['tamsin_k', 944], ['cinderella_dev', 903], ['fennec', 880]],
    brief: 'Seven emails across the first fourteen days. People who quit on day three should hear something different from people who studied for ten minutes. Keep each under 120 words.',
    method: 'Scored against a rubric', criteria: ['Branching by behavior', 'Warmth without nagging', 'Subject lines'], tags: ['lifecycle', 'email'],
  },
  {
    n: 35, title: 'Cluster 40,000 support tickets by root cause', cat: 'Data', host: 'Brightline Telecom', prize: 11750, places: 4,
    due: -11 * D - 6 * 3_600_000, span: 21 * D, entries: 12, done: true,
    top: [['deltawave', 968], ['mintcircuit', 931], ['ravi.codes', 902], ['halcyon', 876]],
    brief: 'Group the tickets into root causes our engineers can act on, not topics. Scored by how well an engineer, blinded to your method, can name each cluster from ten samples.',
    method: 'Scored against a rubric', criteria: ['Engineer can name the cluster', 'Cluster count is defensible', 'Handles multi-issue tickets'], tags: ['clustering', 'nlp', 'support'],
  },
  {
    n: 36, title: 'Pixel-art tileset for a fishing sim', cat: 'Games', host: 'Bobber Interactive', prize: 1900, places: 2,
    due: -15 * D - 1 * 3_600_000, span: 14 * D, entries: 26, done: true,
    top: [['pixelwren', 957], ['paperkite', 912], ['mothra', 880]],
    brief: 'A 16 by 16 tileset covering lake, river, dock and shoreline in four times of day. It must tile without seams and stay readable when the player is moving.',
    method: 'Host scores every entry', criteria: ['Tiles without seams', 'Day to night palette shifts', 'Reads in motion'], tags: ['pixel art', 'tileset'],
  },
  {
    n: 37, title: 'A rate limiter that survives clock skew', cat: 'Coding', host: 'Switchyard', prize: 4100, places: 3,
    due: -18 * D - 7 * 3_600_000, span: 14 * D, entries: 16, done: true,
    top: [['osprey_h', 961], ['kiln.dev', 928], ['jules_ng', 889]],
    brief: 'Implement a distributed token-bucket limiter that keeps working when node clocks disagree by up to five seconds. We run your code against a fault-injection harness.',
    method: 'Measured against a benchmark', criteria: ['Harness pass rate', 'Fairness under skew', 'Throughput'], tags: ['distributed', 'rate limiting'],
  },
  {
    n: 38, title: 'A mascot for a regional credit union', cat: 'Design', host: 'Prairie Valley Credit Union', prize: 6900, places: 5,
    due: -22 * D - 3 * 3_600_000, span: 21 * D, entries: 24, done: true,
    top: [['lumenfox', 959], ['saffron', 931], ['hexbloom', 904], ['aurelia', 872], ['glitchgarden', 841]],
    brief: 'Create a friendly mascot that works on a drive-up sign, a debit card and a cartoon strip. It should not be an animal that has been used by a bank before.',
    method: 'Scored against a rubric', criteria: ['Works at card size and sign size', 'Original in the banking category', 'Expressive across moods'], tags: ['mascot', 'branding'],
  },
  {
    n: 39, title: 'Accessible controls for a platformer', cat: 'Games', host: 'Open Controller Fund', prize: 3050, places: 4,
    due: -27 * D - 5 * 3_600_000, span: 21 * D, entries: 14, done: true,
    top: [['sunnyvale', 944], ['tinyrobot', 918], ['wafflebyte', 887], ['brinecraft', 852]],
    brief: 'Take our open-source platformer and add remappable, one-handed and switch-access control schemes without making the default feel worse. Playtested by three accessibility consultants.',
    method: 'Scored against a rubric', criteria: ['Consultant playtest scores', 'Default scheme unchanged', 'Code is mergeable'], tags: ['accessibility', 'controls', 'open source'],
  },
]
