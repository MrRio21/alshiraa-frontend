import { EmptyState } from '@/components/shared/EmptyState'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { Can } from '@/components/shared/Can'
import { formatQty } from '@/features/transport/utils/shipmentLabels'
import { PAYMENT_REQUESTS_UPDATE_PERMISSION } from '../hooks/usePaymentRequests'
import type { PaymentRequestShipmentSummary } from '../types/paymentRequest.type'
import { t } from '@/i18n/t'

interface PaymentRequestTableProps {
  shipments: PaymentRequestShipmentSummary[]
  isLoading: boolean
  emptyMessage?: string
  onOpenDetails: (shipment: PaymentRequestShipmentSummary) => void
  onPayAllUnpaid: (shipment: PaymentRequestShipmentSummary) => void
}

function clientName(row: PaymentRequestShipmentSummary): string {
  return (
    row.client?.name_ar?.trim() ||
    row.client?.name_en?.trim() ||
    row.client?.code?.trim() ||
    t('عميل غير محدد')
  )
}

export function PaymentRequestTable({
  shipments,
  isLoading,
  emptyMessage = t('لا توجد شحنات بطلبات سداد.'),
  onOpenDetails,
  onPayAllUnpaid,
}: PaymentRequestTableProps) {
  if (isLoading) {
    return (
      <div className="table-container" data-testid="payment-request-list-loading">
        <TableSkeleton rows={8} cols={5} />
      </div>
    )
  }

  if (shipments.length === 0) {
    return (
      <div className="table-container">
        <table className="w-full">
          <tbody>
            <EmptyState title={emptyMessage} colSpan={5} />
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className="table-container" data-testid="payment-request-list">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="table-header">
              <th className="table-cell">{t('رقم المعاملة')}</th>
              <th className="table-cell">{t('العميل')}</th>
              <th className="table-cell">{t('رسوم غير مسددة')}</th>
              <th className="table-cell">{t('إجمالي الرسوم')}</th>
              <th className="table-cell">{t('إجراءات')}</th>
            </tr>
          </thead>
          <tbody>
            {shipments.map((row) => {
              const unpaid = row.fees_unpaid ?? 0
              const total = row.fees_total ?? 0
              return (
                <tr
                  key={row.shipment_id}
                  className="table-row"
                  data-testid={`payment-request-shipment-${row.shipment_id}`}
                >
                  <td className="table-cell">
                    <div className="font-mono font-bold text-slate-900" dir="ltr">
                      {row.transaction_number?.trim() || '—'}
                    </div>
                    {row.bl_number ? (
                      <div className="mt-0.5 text-xs text-slate-500" dir="ltr">
                        B/L {row.bl_number}
                      </div>
                    ) : null}
                  </td>
                  <td className="table-cell font-medium text-slate-800">{clientName(row)}</td>
                  <td className="table-cell">
                    <span
                      className={
                        unpaid > 0
                          ? 'font-semibold text-amber-700'
                          : 'text-slate-500'
                      }
                    >
                      {unpaid}
                    </span>
                    {unpaid > 0 && row.unpaid_amount != null ? (
                      <div className="mt-0.5 text-xs text-slate-500">
                        {formatQty(row.unpaid_amount)} {t('ر.س')}
                      </div>
                    ) : null}
                  </td>
                  <td className="table-cell font-medium text-slate-800">{total}</td>
                  <td className="table-cell">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => onOpenDetails(row)}
                      >
                        {t('التفاصيل')}
                      </button>
                      {unpaid > 0 ? (
                        <Can permission={PAYMENT_REQUESTS_UPDATE_PERMISSION}>
                          <button
                            type="button"
                            className="btn-primary btn-sm"
                            onClick={() => onPayAllUnpaid(row)}
                          >
                            {unpaid > 1
                              ? `${t('سداد الكل')} (${unpaid})`
                              : t('سداد')}
                          </button>
                        </Can>
                      ) : null}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
