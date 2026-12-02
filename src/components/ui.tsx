import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X, type LucideIcon } from 'lucide-react'
import clsx from 'clsx'

type Variant = 'lime' | 'pink' | 'violet' | 'ghost' | 'outline' | 'danger'

const VARIANTS: Record<Variant, string> = {
  lime: 'bg-lime text-ink',
  pink: 'bg-pink text-white',
  violet: 'bg-violet text-white',
  ghost: 'bg-white/5 text-white hover:bg-white/10 hover:text-lime !shadow-none',
  outline: 'border border-white/20 text-white hover:border-lime/50 hover:bg-lime/5 hover:text-lime !shadow-none',
  danger: 'bg-red-500/90 text-white',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: 'sm' | 'md' | 'lg'
  icon?: LucideIcon
  loading?: boolean
}

export function Button({ variant = 'lime', size = 'md', icon: Icon, loading, className, children, disabled, ...rest }: ButtonProps) {
  const sizes = { sm: 'h-9 px-4 text-sm', md: 'h-11 px-5 text-[15px]', lg: 'h-14 px-8 text-lg' }
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={clsx(
        'chunky inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl font-display font-bold tracking-tight disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' && '!min-h-9',
        VARIANTS[variant],
        sizes[size],
        className,
      )}
    >
      {loading ? <Spinner /> : Icon ? <Icon size={size === 'lg' ? 20 : 17} strokeWidth={2.5} /> : null}
      {children}
    </button>
  )
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={clsx('inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent', className)}
      aria-hidden
    />
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('skeleton', className)} aria-hidden />
}

export function Chip({ children, className, color }: { children: ReactNode; className?: string; color?: string }) {
  return (
    <span
      className={clsx('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold uppercase tracking-wider', className)}
      style={color ? { background: color, color: '#0A0910' } : undefined}
    >
      {children}
    </span>
  )
}

function hue(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360
  return h
}

export function Avatar({ seed, label, size = 36 }: { seed: string; label?: string; size?: number }) {
  const h = hue(seed.toLowerCase())
  const text = (label ?? seed).replace(/^@|^0x/, '').slice(0, 2).toUpperCase()
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold text-ink"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        background: `linear-gradient(135deg, hsl(${h} 95% 68%), hsl(${(h + 60) % 360} 90% 58%))`,
      }}
      aria-hidden
    >
      {text}
    </span>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
}: {
  icon: LucideIcon
  title: string
  body?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-12 text-center">
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 text-lime">
        <Icon size={26} />
      </span>
      <h3 className="font-display text-xl font-bold">{title}</h3>
      {body ? <p className="mt-1 max-w-sm text-sm text-mute">{body}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}

export function SectionHeader({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <h2 className="font-display text-2xl font-bold sm:text-3xl">{title}</h2>
        {sub ? <p className="mt-1 text-sm text-mute">{sub}</p> : null}
      </div>
      {action}
    </div>
  )
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onClick={(e) => e.stopPropagation()}
            initial={{ y: 60, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            className="max-h-[92dvh] w-full overflow-y-auto rounded-t-[28px] border border-white/10 bg-panel p-6 shadow-2xl sm:max-w-md sm:rounded-[28px]"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-xl font-bold">{title}</h3>
              <button
                onClick={onClose}
                aria-label="Close"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 hover:bg-white/10"
              >
                <X size={18} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string
  hint?: string
  error?: string | null
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-bold text-white/90">{label}</span>
      {children}
      {error ? <span className="mt-1.5 block text-sm text-pink">{error}</span> : hint ? <span className="mt-1.5 block text-xs text-mute">{hint}</span> : null}
    </label>
  )
}

export const inputCls =
  'w-full rounded-2xl border border-white/10 bg-ink/60 px-4 py-3 text-[15px] text-white placeholder:text-white/30 outline-none transition focus:border-lime/70 focus:ring-2 focus:ring-lime/20 min-h-[48px]'
