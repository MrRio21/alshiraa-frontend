import { useMemo, useState } from 'react'
import { BookOpen } from 'lucide-react'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { Label } from '@/components/ui/label'
import { getPaginatedItems } from '@/lib/normalizePagination'
import {
  LEDGER_ENTRY_TYPE_LABELS,
  todayIsoDate,
  yearStartIsoDate,
} from '../constants/finance.constants'
import { useClientFinanceSummary, useClientLedger } from '../hooks/useClientLedger'
import { formatInvoiceDate, formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import { FinanceQueryError } from './FinanceQueryError'
import { t } from '@/i18n/t'

export function ClientLedgerPage() {
  const [page, setPage] = useState(1)
  const [clientId, setClientId] = useState<number | null>(null)
  const [fromDate, setFromDate] = useState(() => yearStartIsoDate())
  const [toDate, setToDate] = useState(() => todayIsoDate())

  const defaultFrom = yearStartIsoDate()
  const defaultTo = todayIsoDate()
  const isDefaultPeriod = fromDate === defaultFrom && toDate === defaultTo

  const listParams = useMemo(
    () => ({
      page,
      per_page: 20,
      from_date: fromDate || undefined,
      to_date: toDate || undefined,
    }),
    [page, fromDate, toDate]
  )

  const ledgerQuery = useClientLedger(clientId ?? undefined, listParams)
  const summaryQuery = useClientFinanceSummary(clientId ?? undefined)
  const entries = getPaginatedItems(ledgerQuery.data)

  const periodFrom = ledgerQuery.data?.from_date ?? fromDate
  const periodTo = ledgerQuery.data?.to_date ?? toDate

  if (ledgerQuery.isError) {
    return (
      <FinanceQueryError
        error={ledgerQuery.error}
        forbiddenMessage={t('ليس لديك صلاحية لعرض كشف العميل')}
        errorMessage={t('حدث خطأ في تحميل كشف العميل')}
        onRetry={() => ledgerQuery.refetch()}
      />
    )
  }

  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
          <BookOpen className="h-5 w-5 text-navy-700" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('كشف حساب العميل')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            
            {t('حركة الذمم والدفعات المقدمة — افتراضيًا من أول السنة حتى اليوم')}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="card max-w-sm px-4 py-3">
          <label className="mb-1 block text-xs text-slate-500">{t('العميل')}</label>
          <ClientSelect
            value={clientId}
            onChange={(id) => {
              setClientId(id)
              setPage(1)
            }}
            emptyLabel={t('اختر العميل')}
          />
        </div>
        <div className="card px-4 py-3">
          <Label htmlFor="ledger-from" className="mb-1 block text-xs text-slate-500">
            
            {t('من تاريخ')}
          </Label>
          <input
            id="ledger-from"
            type="date"
            className="input w-full min-w-[10rem]"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <div className="card px-4 py-3">
          <Label htmlFor="ledger-to" className="mb-1 block text-xs text-slate-500">
            
            {t('إلى تاريخ')}
          </Label>
          <input
            id="ledger-to"
            type="date"
            className="input w-full min-w-[10rem]"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value)
              setPage(1)
            }}
          />
        </div>
        {!isDefaultPeriod ? (
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => {
              setFromDate(yearStartIsoDate())
              setToDate(todayIsoDate())
              setPage(1)
            }}
          >
            
            {t('من أول السنة حتى اليوم')}
          </button>
        ) : null}
      </div>

      {clientId && summaryQuery.data ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="card p-4">
            <p className="text-xs text-slate-500">{t('رصيد الدفعات المقدمة')}</p>
            <p className="mt-1 text-lg font-semibold text-slate-800">
              {formatInvoiceMoney(summaryQuery.data.advance_balance)}
            </p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-slate-500">{t('الذمم المفتوحة')}</p>
            <p className="mt-1 text-lg font-semibold text-slate-800">
              {formatInvoiceMoney(summaryQuery.data.open_receivable)}
            </p>
          </div>
        </div>
      ) : null}

      {!clientId ? (
        <div className="card p-10 text-center text-slate-500">{t('اختر عميلاً لعرض كشف الحساب')}</div>
      ) : (
        <>
          {periodFrom || periodTo ? (
            <p className="text-sm text-slate-600">
              
              {t('الفترة المعروضة:')}{' '}
              <span dir="ltr">
                {periodFrom || '—'} → {periodTo || '—'}
              </span>
            </p>
          ) : null}
          <div className="table-container">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="table-header">
                    <th className="table-cell">{t('التاريخ')}</th>
                    <th className="table-cell">{t('النوع')}</th>
                    <th className="table-cell">{t('الوصف')}</th>
                    <th className="table-cell">{t('مدين')}</th>
                    <th className="table-cell">{t('دائن')}</th>
                  </tr>
                </thead>
                <tbody>
                  {ledgerQuery.isLoading ? (
                    <TableSkeleton rows={8} cols={5} />
                  ) : entries.length === 0 ? (
                    <EmptyState title={t('لا توجد حركات في هذه الفترة')} colSpan={5} />
                  ) : (
                    entries.map((entry) => (
                      <tr key={entry.id} className="table-row">
                        <td className="table-cell">{formatInvoiceDate(entry.entry_date)}</td>
                        <td className="table-cell">
                          {t(LEDGER_ENTRY_TYPE_LABELS[entry.entry_type ?? '']) ??
                            entry.entry_type ??
                            '—'}
                        </td>
                        <td className="table-cell">{entry.description || '—'}</td>
                        <td className="table-cell">{formatInvoiceMoney(entry.debit)}</td>
                        <td className="table-cell">{formatInvoiceMoney(entry.credit)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <Pagination meta={ledgerQuery.data?.meta} onPageChange={setPage} />
        </>
      )}
    </div>
  )
}
