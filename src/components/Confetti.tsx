import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'

const COLORS = ['#C6FF3D', '#FF4D8D', '#7C5CFF', '#FFD23F', '#22D3EE', '#FF8A1F']

/** Cheap deterministic spread so the burst looks random without calling impure functions during render. */
const spread = (i: number, salt: number) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
  return x - Math.floor(x)
}

/** A short celebratory burst. Renders nothing for people who prefer reduced motion. */
export function Confetti({ run }: { run: boolean }) {
  const [expired, setExpired] = useState(false)
  const pieces = useMemo(
    () =>
      Array.from({ length: 42 }, (_, i) => ({
        id: i,
        x: spread(i, 1) * 100,
        drift: (spread(i, 2) - 0.5) * 240,
        rot: spread(i, 3) * 720 - 360,
        delay: spread(i, 4) * 0.5,
        size: 7 + spread(i, 5) * 9,
        duration: 2.6 + spread(i, 6) * 1.2,
        color: COLORS[i % COLORS.length],
        round: i % 3 === 0,
      })),
    [],
  )
  useEffect(() => {
    if (!run) return
    const t = setTimeout(() => setExpired(true), 4200)
    return () => clearTimeout(t)
  }, [run])
  if (!run || expired || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null
  return (
    <div className="pointer-events-none fixed inset-0 z-[90] overflow-hidden" aria-hidden>
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          initial={{ y: -30, x: 0, opacity: 1, rotate: 0 }}
          animate={{ y: '105vh', x: p.drift, opacity: [1, 1, 0.8], rotate: p.rot }}
          transition={{ duration: p.duration, delay: p.delay, ease: [0.2, 0.6, 0.4, 1] }}
          style={{ left: `${p.x}%`, width: p.size, height: p.round ? p.size : p.size * 1.6, background: p.color, borderRadius: p.round ? 999 : 2 }}
          className="absolute top-0"
        />
      ))}
    </div>
  )
}
