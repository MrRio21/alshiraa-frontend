import { EmptyState } from '@/components/shared/EmptyState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Can } from '@/components/shared/Can'
import { formatShipmentDateTime } from '@/features/shipments/utils/shipmentTableConstants'
import { ViewInvoiceButton } from './ViewInvoiceButton'
import { PAYMENT_REQUESTS_UPDATE_PERMISSION } from '../hooks/usePaymentRequests'
import { paymentRequestStatusLabel } from '../utils/paymentRequestLabels'
import {
  amountDisplay,
  chargeTypeDisplay,
  clientDisplayName,
  invoiceTypeDisplay,
  blNumberDisplay,
  secondaryBlNumberDisplay,
  groupPaymentRequestsByShipment,
  sourceDepartmentDisplay,
  uploadedByDisplay,
  sumPaymentRequestAmounts,
  transactionNumberDisplay,
} from '../utils/paymentRequestDisplay'
import type { PaymentRequest } from '../types/paymentRequest.type'
import { t } from '@/i18n/t'

interface PaymentRequestTableProps {
  requests: PaymentRequest[]
  isLoading: boolean
  emptyMessage?: string
  onOpen: (request: PaymentRequest) => void
  onMarkPaid: (request: PaymentRequest) => void
  onMarkPaidAll: (requests: PaymentRequest[]) => void
}

function statusVariant(status: PaymentRequest['status']) {
  if (status === 'pending') return 'warning' as const
  if (status === 'cancelled') return 'danger' as const
  return 'success' as const
}

function ShipmentGroupSkeleton() {
  return (
    <div className="space-y-4" data-testid="payment-request-list-loading">
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="card overflow-hidden p-4">
          <div className="mb-4 h-6 w-40 animate-pulse rounded-lg bg-slate-100" />
          <div className="space-y-3">
            <div className="h-14 animate-pulse rounded-xl bg-slate-50" />
            <div className="h-14 animate-pulse rounded-xl bg-slate-50" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function PaymentRequestTable({
  requests,
  isLoading,
  emptyMessage = t('لا توجد طلبات سداد معلقة حالياً.'),
  onOpen,
  onMarkPaid,
  onMarkPaidAll,
}: PaymentRequestTableProps) {
  const groups = groupPaymentRequestsByShipment(requests)

  if (isLoading) return <ShipmentGroupSkeleton />

  if (groups.length === 0) {
    return (
      <div className="table-container">
        <table className="w-full">
          <tbody>
            <EmptyState title={emptyMessage} colSpan={1} />
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className="space-y-4" data-testid="payment-request-list">
      {groups.map((group) => {
        const first = group.requests[0]
        const pending = group.requests.filter((request) => request.status === 'pending')
        const bl = blNumberDisplay(first)
        const houseBl = secondaryBlNumberDisplay(first)

        return (
          <article
            key={group.key}
            className="card overflow-hidden"
            data-testid={`payment-request-group-${group.key}`}
          >
            <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 bg-slate-50/80 px-4 py-3.5 sm:px-5">
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-medium text-slate-500">{t('رقم المعاملة')}</p>
                <p className="text-lg font-bold text-slate-900" dir="ltr">
                  {transactionNumberDisplay(first) ?? '—'}
                </p>
                <p className="text-sm font-medium text-slate-700">
                  {clientDisplayName(first) ?? t('عميل غير محدد')}
                </p>
                <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-xs text-slate-500">
                  {bl ? <span dir="ltr">B/L {bl}</span> : null}
                  {houseBl ? <span dir="ltr">H B/L {houseBl}</span> : null}
                  <span>
                    {group.requests.length} {t('طلب')}
                    {pending.length > 0 ? ` · ${pending.length} ${t('معلق')}` : ''}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-3 sm:flex-col sm:items-end">
                <div className="text-start sm:text-end">
                  <p className="text-xs text-slate-500">
                    {pending.length > 0 ? t('المبلغ المعلق') : t('إجمالي المبالغ')}
                  </p>
                  <p className="text-xl font-bold text-navy-800">
                    {sumPaymentRequestAmounts(pending.length > 0 ? pending : group.requests) ?? '—'}
                  </p>
                </div>
                {pending.length > 0 ? (
                  <Can permission={PAYMENT_REQUESTS_UPDATE_PERMISSION}>
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      onClick={() => onMarkPaidAll(pending)}
                    >
                      {pending.length > 1
                        ? `${t('سداد الكل')} (${pending.length})`
                        : t('سداد')}
                    </button>
                  </Can>
                ) : (
                  <span className="text-xs text-slate-400">{t('لا طلبات معلقة')}</span>
                )}
              </div>
            </header>

            <ul className="divide-y divide-slate-100">
              {group.requests.map((request) => {
                const rowPending = request.status === 'pending'
                const department = sourceDepartmentDisplay(request)
                const uploadedBy = uploadedByDisplay(request)
                const invoiceType = invoiceTypeDisplay(request)
                const chargeLabel = chargeTypeDisplay(request)
                const showInvoiceType = Boolean(invoiceType && invoiceType !== chargeLabel)

                return (
                  <li key={request.id} className="px-4 py-3 sm:px-5">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                      <button
                        type="button"
                        className="min-w-0 flex-1 text-start"
                        onClick={() => onOpen(request)}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-800">
                            {chargeLabel ?? `${t('طلب')} #${request.id}`}
                          </span>
                          <StatusBadge
                            variant={statusVariant(request.status)}
                            label={paymentRequestStatusLabel(request.status)}
                          />
                        </div>
                        <p className="mt-1 text-lg font-bold text-slate-900 lg:hidden">
                          {amountDisplay(request) ?? '—'}
                        </p>
                        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-500">
                          {showInvoiceType ? <span>{invoiceType}</span> : null}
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
                      </button>

                      <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                        <p className="hidden text-base font-bold text-slate-900 lg:block">
                          {amountDisplay(request) ?? '—'}
                        </p>
                        <ViewInvoiceButton request={request} compact />
                        <button
                          type="button"
                          className="btn-ghost btn-sm"
                          onClick={() => onOpen(request)}
                        >
                          {t('التفاصيل')}
                        </button>
                        {rowPending ? (
                          <Can permission={PAYMENT_REQUESTS_UPDATE_PERMISSION}>
                            <button
                              type="button"
                              className="btn-secondary btn-sm"
                              onClick={() => onMarkPaid(request)}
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
          </article>
        )
      })}
    </div>
  )
}
