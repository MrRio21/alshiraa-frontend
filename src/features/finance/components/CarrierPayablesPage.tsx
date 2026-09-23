import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Search, Truck } from 'lucide-react'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { hideCols } from '@/components/shared/listTableVisibility'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useCarrierPayables } from '../hooks/useCarrierPayables'
import { formatFinancePartyName, formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import { FinanceQueryError } from './FinanceQueryError'
import type { CarrierPayableListParams, CarrierPayableSummary } from '../types/carrierPayable.type'
import { t } from '@/i18n/t'

function CarrierPayableRow({ row }: { row: CarrierPayableSummary }) {
  const remaining = Number(row.remaining_total ?? 0)

  return (
    <tr className="table-row">
      <td className="table-cell">
        <Link
          to={`/finance/carrier-payables/${row.id}`}
          className="font-semibold text-navy-700 hover:underline"
        >
          {formatFinancePartyName({
            name_ar: row.name_ar,
            name_en: row.name_en,
            code: row.carrier_code,
          })}
        </Link>
      </td>
      <td className="table-cell font-mono text-xs" dir="ltr">
        {row.carrier_code ?? '—'}
      </td>
      <td className="table-cell">{row.phone ?? '—'}</td>
      <td className="table-cell">{formatInvoiceMoney(row.accrued_total, row.currency_code)}</td>
      <td className="table-cell">{formatInvoiceMoney(row.paid_total, row.currency_code)}</td>
      <td className="table-cell font-medium">
        {formatInvoiceMoney(row.remaining_total, row.currency_code)}
      </td>
      <td className="table-cell">
        {remaining > 0 ? (
          <span className="text-xs text-amber-700">{t('غير مسددة')}</span>
        ) : (
          <span className="text-xs text-emerald-700">{t('مسددة')}</span>
        )}
      </td>
    </tr>
  )
}

export function CarrierPayablesPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<CarrierPayableListParams['status']>('outstanding')
  const debouncedSearch = useDebouncedValue(search, 400)

  const listParams = useMemo(
    (): CarrierPayableListParams => ({
      page,
      per_page: 20,
      search: debouncedSearch.trim() || undefined,
      status,
    }),
    [page, debouncedSearch, status]
  )

  const { data, isLoading, isError, error, refetch } = useCarrierPayables(listParams)
  const rows = getPaginatedItems(data)

  if (isError) {
    return (
      <FinanceQueryError
        error={error}
        forbiddenMessage={t('ليس لديك صلاحية لعرض ذمم الناقلين')}
        errorMessage={t('حدث خطأ في تحميل ذمم الناقلين')}
        onRetry={() => refetch()}
      />
    )
  }

  let body: ReactNode
  if (isLoading) {
    body = <TableSkeleton rows={8} cols={6} />
  } else if (rows.length === 0) {
    body = (
      <EmptyState
        icon={Truck}
        title="لا توجد ذمم ناقلين"
        description="تظهر الذمة هنا بعد إصدار فاتورة عميل عليها تكلفة ناقل خارجي."
      />
    )
  } else {
    body = rows.map((row) => <CarrierPayableRow key={row.id} row={row} />)
  }

  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
          <Truck className="h-5 w-5 text-navy-700" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('ذمم الناقلين')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {t('عرض المتبقي لكل ناقل وسداد تكلفة النقل المستحقة من الصندوق أو البنك')}
          </p>
        </div>
      </div>

      <div className="card flex flex-wrap items-end gap-3 px-4 py-3">
        <div className="min-w-0 w-full flex-1 sm:min-w-[180px]">
          <label className="mb-1 block text-xs text-slate-500">{t('بحث')}</label>
          <div className="relative">
            <Search className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input w-full pe-9"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder={t('اسم الناقل أو الكود')}
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-500">{t('الحالة')}</label>
          <select
            className="input min-w-[160px]"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as CarrierPayableListParams['status'])
              setPage(1)
            }}
          >
            <option value="outstanding">{t('غير مسددة')}</option>
            <option value="paid">{t('مسددة')}</option>
            <option value="all">{t('الكل')}</option>
          </select>
        </div>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className={`w-full ${hideCols({ 2: 'lg', 3: 'lg' })}`}>
            <thead>
              <tr className="table-header">
                <th className="table-cell">{t('الناقل')}</th>
                <th className="table-cell">{t('الكود')}</th>
                <th className="table-cell">{t('الهاتف')}</th>
                <th className="table-cell">{t('المستحق')}</th>
                <th className="table-cell">{t('المسدد')}</th>
                <th className="table-cell">{t('المتبقي')}</th>
                <th className="table-cell">{t('الحالة')}</th>
              </tr>
            </thead>
            <tbody>{body}</tbody>
          </table>
        </div>
      </div>

      {!isLoading && rows.length > 0 ? <Pagination meta={data?.meta} onPageChange={setPage} /> : null}
    </div>
  )
}
