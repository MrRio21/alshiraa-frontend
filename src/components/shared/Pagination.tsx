import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { PaginatedMeta } from '@/types/api.type'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'


interface PaginationProps {
  meta?: PaginatedMeta | null
  onPageChange: (page: number) => void
}

function getPageNumbers(current: number, last: number): number[] {
  const pages: number[] = []
  const start = Math.max(1, current - 2)
  const end = Math.min(last, current + 2)

  for (let i = start; i <= end; i++) {
    pages.push(i)
  }

  return pages
}

export function Pagination({ meta, onPageChange }: PaginationProps) {
  if (!meta) return null

  const { current_page, last_page, from, to, total } = meta
  const pages = getPageNumbers(current_page, last_page)

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-slate-500">
        {from != null && to != null
          ? t('عرض {{from}}-{{to}} من {{total}} نتيجة', { from, to, total })
          : t('إجمالي {{total}} نتيجة', { total })}
      </p>

      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(current_page - 1)}
          disabled={current_page <= 1}
          className="btn-secondary btn-sm"
        >
          <ChevronRight className="ltr:rotate-180 w-4 h-4" />
          
          {t('السابق')}
        </button>

        {pages.map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            className={cn(
              'min-w-[2rem] h-8 px-2 rounded-lg text-sm font-medium transition-colors',
              page === current_page
                ? 'bg-navy-700 text-white'
                : 'bg-white border border-slate-200 hover:bg-slate-50 text-slate-600'
            )}
          >
            {page}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(current_page + 1)}
          disabled={current_page >= last_page}
          className="btn-secondary btn-sm"
        >
          
          {t('التالي')}
          <ChevronLeft className="ltr:rotate-180 w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
