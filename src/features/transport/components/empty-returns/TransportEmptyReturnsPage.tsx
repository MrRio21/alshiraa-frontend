import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { cn } from '@/lib/utils'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { TransportListPageLayout } from '../shared/TransportListPageLayout'
import { TransportTablePaginationFooter } from '../shared/TransportTablePaginationFooter'
import {
  TRANSPORT_FILTER_CONTROL,
  TransportFilterField,
  TransportListFilters,
} from '../shared/TransportListFilters'
import { useTransportEmptyReturns } from '../../hooks/useTransportEmptyReturns'
import type { TransportEmptyReturnTab } from '../../types/transportEmptyReturn.type'
import { EmptyReturnRow } from './EmptyReturnRow'
import { t } from '@/i18n/t'

const TABS: { value: TransportEmptyReturnTab; label: string; hint: string }[] = [
  { value: 'pending', label: 'بانتظار الإرجاع', hint: 'سُلّمت للعميل ولم تبدأ رحلة الفارغ' },
  { value: 'returning', label: 'جاري الإرجاع', hint: 'رحلة فارغ جارية أو الفارغ في ساحتنا' },
  { value: 'awaiting_proof', label: 'بانتظار الإثبات', hint: 'تم الإرجاع ولم يُرفع إيميل الرجوع' },
  { value: 'returned', label: 'تم الإرجاع', hint: 'الإرجاع مؤكد والإثبات مرفق' },
]

/**
 * Empties — every container the customer received, until its empty is
 * handed back and the return proof is attached.
 */
export function TransportEmptyReturnsPage() {
  const [tab, setTab] = useState<TransportEmptyReturnTab>('pending')
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [clientId, setClientId] = useState<number | null>(null)
  const [overdue, setOverdue] = useState(false)

  const { data, isLoading, error } = useTransportEmptyReturns({
    tab,
    page,
    per_page: 20,
    search: search || undefined,
    client_id: clientId ?? undefined,
    overdue: overdue || undefined,
  })
  const rows = getPaginatedItems(data)
  const counts = data?.counts
  const returnedTab = tab === 'awaiting_proof' || tab === 'returned'

  const chips = [
    clientId ? { key: 'client', label: t('عميل محدد') } : null,
    overdue ? { key: 'overdue', label: t('المتأخرة فقط') } : null,
  ].filter((chip): chip is { key: string; label: string } => Boolean(chip))

  function clearChip(key: string) {
    if (key === 'client') setClientId(null)
    if (key === 'overdue') setOverdue(false)
    setPage(1)
  }

  function switchTab(next: TransportEmptyReturnTab) {
    setTab(next)
    setPage(1)
    if (next === 'awaiting_proof' || next === 'returned') setOverdue(false)
  }

  if (error) {
    return (
      <div className="px-1 py-8 text-center text-red-500 animate-slide-up">
        <p>{t('حدث خطأ في تحميل البيانات')}</p>
        <p className="mt-2 text-sm text-slate-500">{getErrorMessage(error)}</p>
      </div>
    )
  }

  return (
    <TransportListPageLayout>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg font-bold leading-tight text-slate-900">{t('الفوارغ')}</h1>
          <p className="mt-0.5 hidden text-[12.5px] text-slate-500 sm:block">
            {t('الحاويات التي سُلّمت للعميل — متابعة إرجاع الفارغ وإرفاق إثبات الرجوع')}
          </p>
        </div>
        {!returnedTab && counts && counts.overdue > 0 ? (
          <button
            type="button"
            onClick={() => {
              setOverdue((value) => !value)
              setPage(1)
            }}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold ring-1 ring-inset transition-colors',
              overdue
                ? 'bg-red-600 text-white ring-red-600'
                : 'bg-red-50 text-red-700 ring-red-200 hover:bg-red-100'
            )}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            {t('متأخرة عن موعد الرجوع')}
            <span className="tabular-nums">{counts.overdue}</span>
          </button>
        ) : null}
      </div>

      <div className="inline-flex max-w-full flex-wrap rounded-xl border border-slate-200 bg-slate-100/80 p-1">
        {TABS.map((option) => {
          const active = tab === option.value
          const count = counts ? counts[option.value] : undefined
          return (
            <button
              key={option.value}
              type="button"
              title={t(option.hint)}
              onClick={() => switchTab(option.value)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors',
                active
                  ? option.value === 'returned'
                    ? 'bg-emerald-100 text-emerald-800 shadow-sm'
                    : 'bg-white text-navy-800 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              )}
            >
              {t(option.label)}
              {typeof count === 'number' ? (
                <span
                  className={cn(
                    'rounded-md px-1.5 py-0.5 text-[11px] font-bold tabular-nums',
                    active
                      ? option.value === 'returned'
                        ? 'bg-emerald-200/70 text-emerald-900'
                        : 'bg-navy-50 text-navy-800'
                      : 'bg-slate-200/80 text-slate-600'
                  )}
                >
                  {count}
                </span>
              ) : null}
            </button>
          )
        })}
      </div>

      <TransportListFilters
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={t('بحث برقم الحاوية أو المعاملة أو البوليصة أو الرحلة...')}
        chips={chips}
        onClearChip={clearChip}
        onReset={() => {
          setClientId(null)
          setOverdue(false)
          setPage(1)
        }}
        panelId="empty-returns-filters-panel"
      >
        <TransportFilterField label={t('العميل')} className="col-span-2 sm:col-span-1">
          <div className="lg:w-[180px]">
            <ClientSelect
              activity="transport"
              value={clientId}
              onChange={(id) => {
                setClientId(id)
                setPage(1)
              }}
              allowEmpty
              emptyLabel={t('كل العملاء')}
              className={TRANSPORT_FILTER_CONTROL}
            />
          </div>
        </TransportFilterField>
      </TransportListFilters>

      <div className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm shadow-slate-100/80">
        <div className="overflow-x-auto">
          <table data-testid="empty-returns-table" className="w-full min-w-[980px] text-right text-[13px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11.5px] font-semibold text-slate-500">
                <th className="px-3 py-2.5 font-semibold">{t('الحاوية')}</th>
                <th className="px-3 py-2.5 font-semibold">{t('المعاملة')}</th>
                <th className="px-3 py-2.5 font-semibold">{t('التسليم للعميل')}</th>
                <th className="px-3 py-2.5 font-semibold">
                  {returnedTab ? t('تاريخ الإرجاع') : t('موعد الرجوع')}
                </th>
                <th className="px-3 py-2.5 font-semibold">{t('حالة الفارغ')}</th>
                <th className="px-3 py-2.5 font-semibold">{t('الإجراء')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <SkeletonRows />
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-14 text-center">
                    <p className="text-sm font-semibold text-slate-700">{t('لا توجد حاويات في هذا التبويب')}</p>
                    <p className="mt-1 text-[13px] text-slate-500">
                      {t(TABS.find((option) => option.value === tab)?.hint ?? '')}
                    </p>
                  </td>
                </tr>
              ) : (
                rows.map((row) => <EmptyReturnRow key={row.id} row={row} />)
              )}
            </tbody>
          </table>
        </div>
        {!isLoading && rows.length > 0 ? (
          <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} />
        ) : null}
      </div>
    </TransportListPageLayout>
  )
}

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 6 }).map((_, index) => (
        <tr key={index}>
          {Array.from({ length: 6 }).map((__, cell) => (
            <td key={cell} className="px-3 py-3.5">
              <div className="h-3.5 w-24 animate-pulse rounded bg-slate-100" />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}
