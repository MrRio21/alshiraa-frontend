import { Loader2 } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Can } from '@/components/shared/Can'
import { formatShipmentDateTime } from '@/features/transport/utils/shipmentTableConstants'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { ViewInvoiceButton } from './ViewInvoiceButton'
import {
  PAYMENT_REQUESTS_UPDATE_PERMISSION,
  usePaymentRequests,
} from '../hooks/usePaymentRequests'
import { paymentRequestStatusLabel } from '../utils/paymentRequestLabels'
import {
  amountDisplay,
  chargeTypeDisplay,
  clientDisplayName,
  sourceDepartmentDisplay,
  uploadedByDisplay,
  transactionNumberDisplay,
} from '../utils/paymentRequestDisplay'
import type {
  PaymentRequest,
  PaymentRequestShipmentSummary,
} from '../types/paymentRequest.type'
import { t } from '@/i18n/t'

interface Props {
  shipment: PaymentRequestShipmentSummary | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onPayOne: (request: PaymentRequest) => void
  onPayAll: (requests: PaymentRequest[]) => void
}

function statusVariant(status: PaymentRequest['status']) {
  if (status === 'pending') return 'warning' as const
  if (status === 'cancelled') return 'danger' as const
  return 'success' as const
}

export function PaymentRequestShipmentDetailSheet({
  shipment,
  open,
  onOpenChange,
  onPayOne,
  onPayAll,
}: Props) {
  const shipmentId = shipment?.shipment_id
  const { data, isLoading, isError, refetch } = usePaymentRequests(
    {
      shipment_id: shipmentId,
      per_page: 100,
      page: 1,
    },
    open && shipmentId != null && shipmentId > 0
  )
  const requests = getPaginatedItems(data)
  const pending = requests.filter((request) => request.status === 'pending')
  const first = requests[0]
  const titleTxn =
    shipment?.transaction_number?.trim() ||
    (first ? transactionNumberDisplay(first) : null) ||
    '—'
  const titleClient =
    shipment?.client?.name_ar?.trim() ||
    shipment?.client?.name_en?.trim() ||
    (first ? clientDisplayName(first) : null) ||
    t('عميل غير محدد')

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-full max-w-xl overflow-y-auto p-0">
        <div className="border-b border-slate-100 bg-slate-50 px-5 py-4">
          <SheetHeader className="space-y-1 text-start">
            <SheetTitle className="text-lg">{t('رسوم الشحنة')}</SheetTitle>
            <p className="font-mono text-base font-bold text-slate-900" dir="ltr">
              {titleTxn}
            </p>
            <p className="text-sm text-slate-600">{titleClient}</p>
            <p className="text-xs text-slate-500">
              {shipment?.fees_unpaid ?? pending.length} {t('غير مسددة')} ·{' '}
              {shipment?.fees_total ?? requests.length} {t('إجمالي')}
            </p>
          </SheetHeader>
          {pending.length > 0 ? (
            <div className="mt-3">
              <Can permission={PAYMENT_REQUESTS_UPDATE_PERMISSION}>
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  onClick={() => onPayAll(pending)}
                >
                  {pending.length > 1
                    ? `${t('سداد الكل')} (${pending.length})`
                    : t('سداد')}
                </button>
              </Can>
            </div>
          ) : null}
        </div>

        <div className="px-5 py-4">
          {isLoading ? (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
            </div>
          ) : isError ? (
            <div className="space-y-3 py-8 text-center">
              <p className="text-sm text-red-600">{t('تعذر تحميل رسوم الشحنة')}</p>
              <button type="button" className="btn-secondary btn-sm" onClick={() => refetch()}>
                {t('إعادة المحاولة')}
              </button>
            </div>
          ) : requests.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">{t('لا توجد رسوم لهذه الشحنة')}</p>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {requests.map((request) => {
                const rowPending = request.status === 'pending'
                const department = sourceDepartmentDisplay(request)
                const uploadedBy = uploadedByDisplay(request)
                return (
                  <li key={request.id} className="px-4 py-3">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-800">
                            {chargeTypeDisplay(request) ?? `${t('طلب')} #${request.id}`}
                          </span>
                          <StatusBadge
                            variant={statusVariant(request.status)}
                            label={paymentRequestStatusLabel(request.status)}
                          />
                        </div>
                        <p className="mt-1 text-base font-bold text-slate-900">
                          {amountDisplay(request) ?? '—'}
                        </p>
                        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-500">
                          {department ? <span>{department}</span> : null}
                          {uploadedBy ? (
                            <span>
                              {t('رفع:')} {uploadedBy}
                            </span>
                          ) : null}
                          {request.requested_at ? (
                            <span>{formatShipmentDateTime(request.requested_at)}</span>
                          ) : null}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <ViewInvoiceButton request={request} compact />
                        {rowPending ? (
                          <Can permission={PAYMENT_REQUESTS_UPDATE_PERMISSION}>
                            <button
                              type="button"
                              className="btn-secondary btn-sm"
                              onClick={() => onPayOne(request)}
                            >
                              {t('سداد')}
                            </button>
                          </Can>
                        ) : null}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
