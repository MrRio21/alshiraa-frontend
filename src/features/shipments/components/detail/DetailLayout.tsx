import { useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Dense label-over-value cell — keeps every field, reduces vertical chrome. */
export function DetailField({
  label,
  value,
  mono,
  className,
}: {
  label: string
  value: ReactNode
  mono?: boolean
  className?: string
}) {
  return (
    <div className={cn('min-w-0 rounded-lg bg-slate-50/80 px-3 py-2.5', className)}>
      <p className="text-[11px] font-medium leading-none text-slate-500">{label}</p>
      <div
        className={cn(
          'mt-1.5 text-sm font-medium text-slate-800 break-words',
          mono && 'font-mono tracking-tight'
        )}
      >
        {value ?? '—'}
      </div>
    </div>
  )
}

export function DetailFieldGrid({
  children,
  cols = 3,
  className,
}: {
  children: ReactNode
  cols?: 1 | 2 | 3 | 4
  className?: string
}) {
  return (
    <div
      className={cn(
        'grid grid-cols-1 gap-2',
        cols >= 2 && 'sm:grid-cols-2',
        cols === 3 && 'lg:grid-cols-3',
        cols === 4 && 'lg:grid-cols-4',
        className
      )}
    >
      {children}
    </div>
  )
}

export function DetailPanel({
  title,
  description,
  action,
  children,
  className,
  tone = 'default',
  compact = false,
}: {
  title?: string
  description?: string
  action?: ReactNode
  children: ReactNode
  className?: string
  tone?: 'default' | 'accent' | 'warning'
  compact?: boolean
}) {
  return (
    <section
      className={cn(
        'overflow-hidden rounded-2xl border bg-white shadow-[var(--shadow-xs)]',
        compact && 'rounded-xl',
        tone === 'default' && 'border-slate-200/80',
        tone === 'accent' && 'border-navy-200/80 ring-1 ring-navy-700/5',
        tone === 'warning' && 'border-amber-200/80',
        className
      )}
    >
      {(title || action) && (
        <div
          className={cn(
            'flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/70',
            compact ? 'px-3 py-2' : 'px-4 py-3'
          )}
        >
          <div className="min-w-0">
            {title ? (
              <h2 className={cn('break-words font-semibold text-slate-800', compact ? 'text-[13px]' : 'text-sm')}>
                {title}
              </h2>
            ) : null}
            {description ? <p className="mt-0.5 break-words text-xs text-slate-500">{description}</p> : null}
          </div>
          {action ? <div className="min-w-0 sm:flex-shrink-0">{action}</div> : null}
        </div>
      )}
      <div className={compact ? 'p-3' : 'p-4'}>{children}</div>
    </section>
  )
}

/** Collapsible panel — data stays available; secondary blocks start open. */
export function DetailCollapse({
  title,
  description,
  children,
  defaultOpen = true,
  className,
}: {
  title: string
  description?: string
  children: ReactNode
  defaultOpen?: boolean
  className?: string
}) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <section
      className={cn(
        'overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[var(--shadow-xs)]',
        className
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 bg-slate-50/70 px-4 py-3 text-right transition-colors hover:bg-slate-50"
        aria-expanded={open}
      >
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
          {description ? <p className="mt-0.5 text-xs text-slate-500">{description}</p> : null}
        </div>
        <ChevronDown
          className={cn(
            'h-4 w-4 flex-shrink-0 text-slate-400 transition-transform duration-200',
            open && 'rotate-180'
          )}
        />
      </button>
      {open ? <div className="border-t border-slate-100 p-4">{children}</div> : null}
    </section>
  )
}

export function DetailNotice({
  children,
  tone = 'amber',
}: {
  children: ReactNode
  tone?: 'amber' | 'slate' | 'red' | 'emerald'
}) {
  return (
    <p
      className={cn(
        'rounded-xl border px-3 py-2.5 text-sm',
        tone === 'amber' && 'border-amber-100 bg-amber-50 text-amber-800',
        tone === 'slate' && 'border-slate-200 bg-slate-50 text-slate-600',
        tone === 'red' && 'border-red-100 bg-red-50 text-red-700',
        tone === 'emerald' && 'border-emerald-100 bg-emerald-50 text-emerald-800'
      )}
    >
      {children}
    </p>
  )
}

export function DetailMetaChip({
  label,
  value,
  mono,
}: {
  label: string
  value: ReactNode
  mono?: boolean
}) {
  return (
    <div className="min-w-0 rounded-xl border border-white/15 bg-white/12 px-3 py-2 backdrop-blur-sm">
      <p className="text-[10px] font-medium uppercase tracking-wide text-blue-50/70">{label}</p>
      <p
        className={cn(
          'mt-1 break-words text-sm font-semibold text-white',
          mono && 'font-mono tracking-tight'
        )}
      >
        {value ?? '—'}
      </p>
    </div>
  )
}
