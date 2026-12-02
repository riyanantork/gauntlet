export function usd(n: number, opts: { cents?: boolean; compact?: boolean } = {}): string {
  if (opts.compact && n >= 100_000) {
    return '$' + new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
  }
  const showCents = opts.cents ?? !Number.isInteger(n)
  return (
    '$' +
    n.toLocaleString('en-US', {
      minimumFractionDigits: showCents ? 2 : 0,
      maximumFractionDigits: showCents ? 2 : 0,
    })
  )
}

export function shortAddr(a: string): string {
  return a.startsWith('0x') && a.length > 12 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a
}

export function timeAgo(ms: number, now = Date.now()): string {
  const s = Math.max(0, Math.floor((now - ms) / 1000))
  if (s < 45) return 'just now'
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}m ago`
  if (s < 86400) return `${Math.round(s / 3600)}h ago`
  if (s < 86400 * 30) return `${Math.round(s / 86400)}d ago`
  return new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function fmtDate(ms: number): string {
  return new Date(ms).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export interface Remaining {
  total: number
  d: number
  h: number
  m: number
  s: number
  over: boolean
}

export function remaining(deadline: number, now = Date.now()): Remaining {
  const total = deadline - now
  const t = Math.max(0, total)
  return {
    total,
    d: Math.floor(t / 86_400_000),
    h: Math.floor((t % 86_400_000) / 3_600_000),
    m: Math.floor((t % 3_600_000) / 60_000),
    s: Math.floor((t % 60_000) / 1000),
    over: total <= 0,
  }
}

export function countdownShort(deadline: number, now = Date.now()): string {
  const r = remaining(deadline, now)
  if (r.over) return 'Closed'
  if (r.d > 0) return `${r.d}d ${r.h}h`
  if (r.h > 0) return `${r.h}h ${r.m}m`
  return `${r.m}m ${String(r.s).padStart(2, '0')}s`
}

export function scoreText(score: number | null): string {
  return score === null ? '—' : (score / 10).toFixed(1)
}

export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

export function bytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}
