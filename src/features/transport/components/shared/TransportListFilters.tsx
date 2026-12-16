import { useId, useState, type ReactNode } from 'react'
import { Filter, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'

export const TRANSPORT_FILTER_CONTROL =
  'h-9 w-full max-w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 text-[13px] text-slate-700 shadow-none focus:border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-300'

export const TRANSPORT_SEARCH_CONTROL =
  'h-9 w-full rounded-lg border border-slate-200 bg-white py-0 pe-9 ps-2.5 text-[13px] text-slate-800 shadow-none placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-300'

export interface TransportFilterChip {
  key: string
  label: string
}

interface TransportListFiltersProps {
  search: string
  onSearchChange: (value: string) => void
  searchPlaceholder: string
  chips?: TransportFilterChip[]
  onClearChip?: (key: string) => void
  onReset?: () => void
  panelId?: string
  children?: ReactNode
}

export function TransportFilterField({
  label,
  className,
  inlineLabel,
  children,
}: {
  label: string
  className?: string
  /** Keep the label visible beside the control on wide screens (e.g. «from» / «to» dates). */
  inlineLabel?: boolean
  children: ReactNode
}) {
  return (
    <label className={cn('grid min-w-0 gap-1', inlineLabel ? 'lg:flex lg:items-center lg:gap-1.5' : 'lg:contents', className)}>
      <span className={cn('text-[10px] font-medium text-slate-500', inlineLabel ? 'lg:whitespace-nowrap lg:text-xs' : 'lg:hidden')}>{label}</span>
      {children}
    </label>
  )
}

export function TransportListFilters({
  search,
  onSearchChange,
  searchPlaceholder,
  chips = [],
  onClearChip,
  onReset,
  panelId,
  children,
}: TransportListFiltersProps) {
  const [open, setOpen] = useState(false)
  const generatedId = useId()
  const id = panelId ?? generatedId
  const activeCount = chips.length
  const hasExtraFilters = Boolean(children)

  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
      <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center lg:gap-2">
        <div className="flex w-full items-center gap-2 lg:min-w-[16rem] lg:max-w-md lg:flex-1">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute end-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              className={TRANSPORT_SEARCH_CONTROL}
              placeholder={searchPlaceholder}
              aria-label={t('بحث')}
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
            />
          </div>
          {hasExtraFilters ? (
            <button
              type="button"
              className={cn(
                'btn-secondary btn-sm h-9 shrink-0 px-3 lg:hidden',
                open && 'border-navy-200 bg-navy-50 text-navy-800'
              )}
              aria-expanded={open}
              aria-controls={id}
              onClick={() => setOpen((value) => !value)}
            >
              <Filter className="h-3.5 w-3.5" />
              {t('فلاتر')}
              {activeCount > 0 ? (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-navy-700 px-1.5 text-[10px] font-semibold text-white">
                  {activeCount}
                </span>
              ) : null}
            </button>
          ) : null}
        </div>

        {!open && activeCount > 0 && onClearChip ? (
          <div className="flex flex-wrap items-center gap-1.5 lg:hidden">
            {chips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                className="inline-flex max-w-full items-center gap-1 rounded-full bg-navy-50 px-2.5 py-1 text-[11px] font-medium text-navy-800"
                onClick={() => onClearChip(chip.key)}
              >
                <span className="truncate">{t(chip.label)}</span>
                <X className="h-3 w-3 shrink-0" />
              </button>
            ))}
            {onReset ? (
              <button type="button" className="btn-ghost btn-sm px-2 text-xs" onClick={onReset}>
                {t('مسح الكل')}
              </button>
            ) : null}
          </div>
        ) : null}

        {hasExtraFilters ? (
          <div
            id={id}
            className={cn(
              'grid w-full grid-cols-2 gap-2 lg:contents',
              !open && 'max-lg:hidden'
            )}
          >
            {children}
            {activeCount > 0 && onReset ? (
              <button
                type="button"
                className="btn-ghost btn-sm col-span-2 justify-self-start lg:col-auto"
                onClick={onReset}
              >
                {t('إعادة ضبط')}
                <span className="me-1 text-xs text-navy-700">
                  {activeCount} {t('فلتر نشط')}
                </span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}
