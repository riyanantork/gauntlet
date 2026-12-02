import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X, type LucideIcon } from 'lucide-react'
import clsx from 'clsx'

type Variant = 'lime' | 'ghost' | 'outline' | 'danger' | 'pink' | 'violet'

const VARIANTS: Record<Variant, string> = {
  lime: 'bg-lime text-ink hover:brightness-95',
  ghost: 'bg-white/[0.06] text-white hover:bg-white/[0.1]',
  outline: 'border border-edge text-white hover:bg-white/[0.05] hover:border-white/20',
  danger: 'border border-pink/40 text-pink hover:bg-pink/10',
  pink: 'border border-edge text-white hover:bg-white/[0.05]',
  violet: 'border border-edge text-white hover:bg-white/[0.05]',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: 'sm' | 'md' | 'lg'
  icon?: LucideIcon
  loading?: boolean
}

export function Button({ variant = 'lime', size = 'md', icon: Icon, loading, className, children, disabled, ...rest }: ButtonProps) {
  const sizes = {
    sm: 'h-11 px-3 text-[13px] sm:h-8',
    md: 'h-11 px-4 text-sm sm:h-10',
    lg: 'h-12 px-5 text-sm sm:h-11',
  }
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={clsx(
        'btn inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium disabled:cursor-not-allowed disabled:opacity-45',
        VARIANTS[variant],
        sizes[size],
        className,
      )}
    >
      {loading ? <Spinner /> : Icon ? <Icon size={15} strokeWidth={2} /> : null}
      {children}
    </button>
  )
}

export function Spinner({ className }: { className?: string }) {
  return <span className={clsx('inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent', className)} aria-hidden />
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('skeleton', className)} aria-hidden />
}

export function Chip({ children, className }: { children: ReactNode; className?: string; color?: string }) {
  return <span className={clsx('inline-flex items-center gap-1 rounded-md border border-edge px-1.5 py-0.5 text-xs text-white/80', className)}>{children}</span>
}

function hue(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360
  return h
}

export function Avatar({ seed, label, size = 28 }: { seed: string; label?: string; size?: number }) {
  const h = hue(seed.toLowerCase())
  const text = (label ?? seed).replace(/^@|^0x/, '').slice(0, 2).toUpperCase()
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-medium text-white/85"
      style={{ width: size, height: size, fontSize: Math.max(10, size * 0.38), background: `hsl(${h} 22% 26%)` }}
      aria-hidden
    >
      {text}
    </span>
  )
}

/** One line and one action. */
export function EmptyState({ icon: Icon, title, action }: { icon?: LucideIcon; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-edge px-6 py-10 text-center">
      {Icon ? <Icon size={18} className="text-mute" /> : null}
      <p className="text-sm text-white/80">{title}</p>
      {action}
    </div>
  )
}

export function SectionHeader({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div className="min-w-0">
        <h2 className="t-section">{title}</h2>
        {sub ? <p className="mt-0.5 text-[13px] text-mute">{sub}</p> : null}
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
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/70 sm:items-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onClick={(e) => e.stopPropagation()}
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 8, opacity: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl border border-edge bg-panel p-5 sm:max-w-md sm:rounded-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="t-section">{title}</h3>
              <button onClick={onClose} aria-label="Close" className="btn -mr-2 flex h-10 w-10 items-center justify-center rounded-lg text-mute hover:bg-white/[0.06] hover:text-white">
                <X size={16} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string | null; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-white/80">{label}</span>
      {children}
      {error ? <span className="mt-1.5 block text-xs text-pink">{error}</span> : hint ? <span className="mt-1.5 block text-xs text-mute">{hint}</span> : null}
    </label>
  )
}

export const inputCls =
  'w-full min-h-[44px] rounded-lg border border-edge bg-panel px-3 py-2 text-sm text-white placeholder:text-white/30 outline-none transition-colors hover:border-white/20 focus:border-lime/60 sm:min-h-[40px]'
