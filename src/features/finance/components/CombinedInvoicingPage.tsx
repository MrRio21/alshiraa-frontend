import { useMemo, useState } from 'react'
import { FileText, Search } from 'lucide-react'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useShipments } from '@/features/shipments/hooks/useShipments'
import { formatShipmentNumber, STAGE_LABELS } from '@/features/shipments/utils/shipmentLabels'
import type { Shipment } from '@/features/shipments/types/shipment.type'
import { CLIENT_INVOICE_PERMISSIONS } from '../constants/clientInvoice.constants'
import { formatFinancePartyName } from '../utils/clientInvoiceDisplay'
import { FinanceQueryError } from './FinanceQueryError'
import { IssueCombinedInvoiceDialog } from './IssueCombinedInvoiceDialog'
import { t } from '@/i18n/t'

export function CombinedInvoicingPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 400)
  const [target, setTarget] = useState<Shipment | null>(null)

  const params = useMemo(
    () => ({
      page,
      per_page: 15,
      search: debouncedSearch || undefined,
      sort_by: 'transaction_date',
      sort_dir: 'desc' as const,
    }),
    [page, debouncedSearch]
  )

  const { data, isLoading, isError, error, refetch } = useShipments(params)
  const shipments = getPaginatedItems(data)

  if (isError) {
    return (
      <FinanceQueryError
        error={error}
        forbiddenMessage={t('ليس لديك صلاحية لعرض الشحنات للفوترة المجمّعة')}
        errorMessage={t('حدث خطأ في تحميل الشحنات')}
        onRetry={() => refetch()}
      />
    )
  }

  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
          <FileText className="h-5 w-5 text-navy-700" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('فاتورة الشحنة المجمّعة')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            
            {t('إصدار فاتورة واحدة للتخليص والنقل (والساحة اختيارياً) ثم طباعتها في PDF واحد')}
          </p>
        </div>
      </div>

      <div className="card px-4 py-3">
        <div className="list-filter-search max-w-md">
          <Search className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input pe-9"
            placeholder={t('بحث برقم المعاملة أو العميل...')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full table-sticky-actions">
            <thead>
              <tr className="table-header">
                <th className="table-cell">{t('رقم المعاملة')}</th>
                <th className="table-cell">{t('العميل')}</th>
                <th className="table-cell">{t('المرحلة')}</th>
                <th className="table-cell">{t('الإجراء')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={4} />
              ) : shipments.length === 0 ? (
                <EmptyState
                  title={t('لا توجد شحنات')}
                  description={t('جرّب تعديل البحث أو تأكد من صلاحية عرض الشحنات')}
                  icon={FileText}
                  colSpan={4}
                />
              ) : (
                shipments.map((shipment) => (
                  <tr key={shipment.id} className="table-row">
                    <td className="table-cell font-mono text-sm" dir="ltr">
                      {formatShipmentNumber(shipment)}
                    </td>
                    <td className="table-cell">{formatFinancePartyName(shipment.client)}</td>
                    <td className="table-cell text-sm text-slate-600">
                      {t(STAGE_LABELS[shipment.current_stage]) ?? shipment.current_stage ?? '—'}
                    </td>
                    <td className="table-cell">
                      <Can permission={CLIENT_INVOICE_PERMISSIONS.store}>
                        <button
                          type="button"
                          className="btn-primary btn-sm"
                          onClick={() => setTarget(shipment)}
                        >
                          
                          {t('إصدار فاتورة مجمّعة')}
                        </button>
                      </Can>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!isLoading && shipments.length > 0 ? (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      ) : null}

      <IssueCombinedInvoiceDialog
        shipmentId={target?.id ?? null}
        contextLabel={target ? formatShipmentNumber(target) : ''}
        clientLabel={target ? formatFinancePartyName(target.client) : undefined}
        open={target != null}
        onOpenChange={(open) => {
          if (!open) setTarget(null)
        }}
      />
    </div>
  )
}
