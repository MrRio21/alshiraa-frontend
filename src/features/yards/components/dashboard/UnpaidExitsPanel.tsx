import { HandCoins } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ExitInvoiceState } from '@/features/yard-entries/components/ExitInvoiceState'
import { useYardExits } from '@/features/yard-entries/hooks/useYardExits'
import { getEntryCargoLabel } from '@/features/yard-entries/types/yardEntry.type'
import { formatYardDateTime, formatYardMoney } from '@/features/yard-entries/utils/yardStay'
import { t } from '@/i18n/t'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { ActivityPanel } from './ActivityPanel'

/** Containers of cash clients that left while their amount is still owed, the oldest first, each with its next step. */
export function UnpaidExitsPanel({ yardId }: { yardId: number }) {
  const { data, isLoading, isError } = useYardExits({ yard_id: yardId, left_unpaid: 1, per_page: 6, sort_by: 'exited_at', sort_dir: 'asc' })
  const exits = getPaginatedItems(data)
  const count = data ? getTotalCount(data) : 0

  return (
    <ActivityPanel
      title={count > 0 ? `${t('حاويات خرجت ولم تُسدَّد بعد')} (${count})` : t('حاويات خرجت ولم تُسدَّد بعد')}
      icon={HandCoins}
      viewAllHref="/yard-exits?state=left_unpaid"
      isLoading={isLoading}
      isEmpty={exits.length === 0}
      emptyText={isError ? t('حدث خطأ في تحميل البيانات') : t('لا توجد مبالغ مستحقة على حاويات خرجت')}
    >
      {exits.map((exit) => {
        const entry = exit.yard_entry
        return (
          <li key={exit.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-5">
            <div className="min-w-0 flex-1 basis-56">
              <p className="truncate text-sm font-medium text-slate-800">{entry?.client_name || '—'}</p>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                <Link to={`/yard-entries/${exit.yard_entry_id}`} className="font-mono font-medium text-navy-700 hover:underline">
                  <bdi dir="ltr">{entry?.entry_number ?? `#${exit.yard_entry_id}`}</bdi>
                </Link>
                {entry && <bdi>{getEntryCargoLabel(entry)}</bdi>}
              </p>
            </div>
            <div className="min-w-0 text-xs text-slate-500 max-sm:basis-full sm:w-64 sm:shrink-0">
              <p>
                {t('خرجت في')} <bdi>{formatYardDateTime(exit.released_at ?? exit.exited_at)}</bdi>
              </p>
              {exit.unpaid_release_reason && (
                <p className="mt-0.5 break-words">
                  {exit.released_by_name ? `${exit.released_by_name}: ` : ''}
                  {exit.unpaid_release_reason}
                </p>
              )}
            </div>
            <div className="ms-auto text-end sm:w-36 sm:shrink-0">
              <p className="text-sm font-semibold text-navy-700" title={t('قبل الضريبة')}>{formatYardMoney(exit.total_amount)}</p>
              <ExitInvoiceState exit={exit} />
            </div>
          </li>
        )
      })}
    </ActivityPanel>
  )
}
