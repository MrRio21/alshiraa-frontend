import { StatusBadge } from '@/components/shared/StatusBadge'
import { EmptyState } from '@/components/shared/EmptyState'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { Can } from '@/components/shared/Can'
import { formatShipmentDateTime } from '@/features/shipments/utils/shipmentTableConstants'
import type { Shipment } from '@/features/shipments/types/shipment.type'
import { ViewInvoiceButton } from './ViewInvoiceButton'
import { PAYMENT_REQUESTS_UPDATE_PERMISSION } from '../hooks/usePaymentRequests'
import { paymentRequestStatusLabel } from '../utils/paymentRequestLabels'
import {
  amountDisplay,
  chargeTypeDisplay,
  clientDisplayName,
  invoiceNumberDisplay,
  issuerDisplay,
  paymentRequestShipmentId,
  requestedByDisplay,
  transactionNumberDisplay,
} from '../utils/paymentRequestDisplay'
import type { PaymentRequest } from '../types/paymentRequest.type'

const COLS = 10

interface PaymentRequestTableProps {
  requests: PaymentRequest[]
  shipmentsById: Map<number, Shipment>
  isLoading: boolean
  onOpen: (request: PaymentRequest) => void
  onMarkPaid: (request: PaymentRequest) => void
}

export function PaymentRequestTable({
  requests,
  shipmentsById,
  isLoading,
  onOpen,
  onMarkPaid,
}: PaymentRequestTableProps) {
  return (
    <div className="table-container">
      <div className="overflow-x-auto">
        <table className="w-full" dir="rtl">
          <thead className="table-header">
            <tr>
              <th className="table-header-cell">رقم المعاملة</th>
              <th className="table-header-cell">العميل</th>
              <th className="table-header-cell">نوع الرسم</th>
              <th className="table-header-cell">المبلغ</th>
              <th className="table-header-cell">رقم الفاتورة</th>
              <th className="table-header-cell">الجهة المصدرة</th>
              <th className="table-header-cell">تاريخ الطلب</th>
              <th className="table-header-cell">طالب السداد</th>
              <th className="table-header-cell">الحالة</th>
              <th className="table-header-cell">إجراء</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <TableSkeleton rows={8} cols={COLS - 1} />
            ) : requests.length === 0 ? (
              <EmptyState title="لا توجد طلبات سداد معلقة حالياً." colSpan={COLS} />
            ) : (
              requests.map((request) => {
                const shipment = shipmentsById.get(paymentRequestShipmentId(request) ?? 0)
                const pending = request.status === 'pending'
                return (
                  <tr key={request.id} className="table-row">
                    <td className="table-cell">
                      <button
                        type="button"
                        className="font-medium text-navy-700 hover:underline"
                        onClick={() => onOpen(request)}
                      >
                        {transactionNumberDisplay(request, shipment) ?? '—'}
                      </button>
                    </td>
                    <td className="table-cell">{clientDisplayName(request, shipment) ?? '—'}</td>
                    <td className="table-cell">{chargeTypeDisplay(request) ?? '—'}</td>
                    <td className="table-cell">{amountDisplay(request) ?? '—'}</td>
                    <td className="table-cell">{invoiceNumberDisplay(request) ?? '—'}</td>
                    <td className="table-cell">{issuerDisplay(request) ?? '—'}</td>
                    <td className="table-cell text-sm">
                      {formatShipmentDateTime(request.requested_at)}
                    </td>
                    <td className="table-cell">{requestedByDisplay(request) ?? '—'}</td>
                    <td className="table-cell">
                      <StatusBadge
                        variant={pending ? 'warning' : 'success'}
                        label={paymentRequestStatusLabel(request.status)}
                      />
                    </td>
                    <td className="table-cell">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <ViewInvoiceButton request={request} />
                        {pending && (
                          <Can permission={PAYMENT_REQUESTS_UPDATE_PERMISSION}>
                            <button
                              type="button"
                              className="btn-primary btn-sm"
                              onClick={() => onMarkPaid(request)}
                            >
                              تعليم كمسدد
                            </button>
                          </Can>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
