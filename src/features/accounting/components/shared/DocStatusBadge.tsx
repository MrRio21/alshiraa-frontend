import { cn } from '@/lib/utils'

export type DocStatusTone = 'active' | 'cancelled' | 'pending' | 'done'

const TONES: Record<DocStatusTone, { badge: string; dot: string }> = {
  active: { badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15', dot: 'bg-emerald-500' },
  done: { badge: 'bg-sky-50 text-sky-700 ring-sky-600/15', dot: 'bg-sky-500' },
  pending: { badge: 'bg-amber-50 text-amber-700 ring-amber-600/20', dot: 'bg-amber-500' },
  cancelled: { badge: 'bg-slate-100 text-slate-500 ring-slate-500/15', dot: 'bg-slate-400' },
}

/** A document's state (voucher, invoice, entry) as a dot and a word, the same everywhere in accounting. */
export function DocStatusBadge({ tone, label, className }: { tone: DocStatusTone; label: string; className?: string }) {
  const style = TONES[tone]
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset', style.badge, className)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', style.dot)} aria-hidden />
      {label}
    </span>
  )
}
