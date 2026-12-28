import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { PaginatedMeta } from '@/types/api.type'
import { t } from '@/i18n/t'


interface TransportTablePaginationFooterProps {
  meta?: PaginatedMeta | null
  onPageChange: (page: number) => void
}

function getPageNumbers(current: number, last: number): number[] {
  const pages: number[] = []
  const start = Math.max(1, current - 2)
  const end = Math.min(last, current + 2)
  for (let i = start; i <= end; i++) pages.push(i)
  return pages
}

/** Compact table-integrated pagination footer for Transport list pages. */
export function TransportTablePaginationFooter({
  meta,
  onPageChange,
}: TransportTablePaginationFooterProps) {
  if (!meta) return null

  const { current_page, last_page, from, to, total } = meta
  const pages = getPageNumbers(current_page, last_page)
  const countLabel =
    from != null && to != null
      ? t('عرض {{from}}–{{to}} من {{total}} نتيجة', { from, to, total })
      : t('إجمالي {{total}} نتيجة', { total })

  return (
    <div className="flex min-h-12 flex-col items-center justify-between gap-2 border-t border-slate-200 bg-white px-3 py-2 sm:flex-row sm:gap-3">
      <p className="text-[12px] leading-none text-slate-500">{countLabel}</p>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(current_page - 1)}
          disabled={current_page <= 1}
          className={cn(
            'inline-flex h-8 items-center gap-1 rounded-md border px-2 text-[12px] font-medium transition-colors',
            current_page <= 1
              ? 'cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          )}
        >
          <ChevronRight className="ltr:rotate-180 h-3.5 w-3.5" />
          
          {t('السابق')}
        </button>

        {pages.map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            className={cn(
              'inline-flex h-8 w-8 items-center justify-center rounded-md text-[12px] font-semibold tabular-nums transition-colors',
              page === current_page
                ? 'bg-navy-700 text-white'
                : 'border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-700'
            )}
          >
            {page}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(current_page + 1)}
          disabled={current_page >= last_page}
          className={cn(
            'inline-flex h-8 items-center gap-1 rounded-md border px-2 text-[12px] font-medium transition-colors',
            current_page >= last_page
              ? 'cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          )}
        >
          
          {t('التالي')}
          <ChevronLeft className="ltr:rotate-180 h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}
