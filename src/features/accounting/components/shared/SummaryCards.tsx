import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface SummaryCardItem {
  key: string
  label: string
  /** Already formatted (money via AmountText, or a count). */
  value: React.ReactNode
  hint?: React.ReactNode
  icon?: LucideIcon
  /** Tailwind classes for the icon tile, e.g. 'bg-sky-50 text-sky-600'. */
  tone?: string
}

/** A row of figure cards above an accounting list. Shows a pulse while the first load runs. */
export function SummaryCards({ items, loading }: { items: SummaryCardItem[]; loading?: boolean }) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4" aria-busy="true">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-[84px] animate-pulse rounded-xl border border-slate-100 bg-slate-50" />
        ))}
      </div>
    )
  }
  if (items.length === 0) return null

  return (
    <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
      {items.map(({ key, label, value, hint, icon: Icon, tone }) => (
        <div key={key} className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm sm:p-4" data-testid={`summary-${key}`}>
          {Icon ? (
            <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', tone ?? 'bg-slate-100 text-slate-600')}>
              <Icon className="h-[18px] w-[18px]" aria-hidden />
            </span>
          ) : null}
          <div className="min-w-0">
            <p className="truncate text-xs text-slate-500">{label}</p>
            <div className="mt-1 truncate text-base font-bold text-slate-900 sm:text-lg">{value}</div>
            {hint ? <p className="mt-0.5 truncate text-[11px] text-slate-400">{hint}</p> : null}
          </div>
        </div>
      ))}
    </div>
  )
}
