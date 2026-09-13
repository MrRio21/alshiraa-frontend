import { Fragment, useState } from 'react'
import { ChevronLeft } from 'lucide-react'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { EmptyState } from '@/components/shared/EmptyState'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { Can } from '@/components/shared/Can'
import { cn } from '@/lib/utils'
import { formatShipmentDateTime } from '@/features/shipments/utils/shipmentTableConstants'
import { ViewInvoiceButton } from './ViewInvoiceButton'
import { PAYMENT_REQUESTS_UPDATE_PERMISSION } from '../hooks/usePaymentRequests'
import { paymentRequestStatusLabel } from '../utils/paymentRequestLabels'
import {
  amountDisplay,
  chargeTypeDisplay,
  clientDisplayName,
  groupPaymentRequestsByShipment,
  invoiceTypeDisplay,
  blNumberDisplay,
  secondaryBlNumberDisplay,
  sourceDepartmentDisplay,
  uploadedByDisplay,
  sumPaymentRequestAmounts,
  transactionNumberDisplay,
} from '../utils/paymentRequestDisplay'
import type { PaymentRequest } from '../types/paymentRequest.type'
import { t } from '@/i18n/t'

const COLS = 7

interface PaymentRequestTableProps {
  requests: PaymentRequest[]
  isLoading: boolean
  emptyMessage?: string
  onOpen: (request: PaymentRequest) => void
  onMarkPaid: (request: PaymentRequest) => void
  onMarkPaidAll: (requests: PaymentRequest[]) => void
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
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})

  const toggle = (key: string) => {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  return (
    <div className="table-container">
      <div className="overflow-x-auto">
        <table className="table-sticky-actions w-full">
          <thead className="table-header">
            <tr>
              <th className="table-header-cell w-10" />
              <th className="table-header-cell">{t('رقم المعاملة')}</th>
              <th className="table-header-cell">{t('العميل')}</th>
              <th className="table-header-cell hidden lg:table-cell">{t('عدد الطلبات')}</th>
              <th className="table-header-cell">{t('إجمالي المبالغ')}</th>
              <th className="table-header-cell hidden xl:table-cell">{t('أحدث طلب')}</th>
              <th className="table-header-cell">{t('إجراء')}</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <TableSkeleton rows={8} cols={COLS - 1} />
            ) : groups.length === 0 ? (
              <EmptyState title={emptyMessage} colSpan={COLS} />
            ) : (
              groups.map((group) => {
                const first = group.requests[0]
                const isOpen = Boolean(expanded[group.key])
                const pending = group.requests.filter((r) => r.status === 'pending')
                const timestamps = group.requests
                  .map((r) => r.requested_at)
                  .filter(Boolean)
                  .sort()
                const latestAt = timestamps[timestamps.length - 1]

                return (
                  <Fragment key={group.key}>
                    <tr className="table-row bg-slate-50/80">
                      <td className="table-cell">
                        <button
                          type="button"
                          className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-white hover:text-navy-700"
                          aria-expanded={isOpen}
                          aria-label={isOpen ? t('طي الطلبات') : t('عرض الطلبات')}
                          onClick={() => toggle(group.key)}
                        >
                          <ChevronLeft
                            className={cn(
                              'h-4 w-4 transition-transform duration-200',
                              isOpen && '-rotate-90'
                            )}
                          />
                        </button>
                      </td>
                      <td className="table-cell">
                        <button
                          type="button"
                          className="font-semibold text-navy-800 hover:underline"
                          onClick={() => toggle(group.key)}
                        >
                          {transactionNumberDisplay(first) ?? '—'}
                        </button>
                      </td>
                      <td className="table-cell font-medium">
                        {clientDisplayName(first) ?? '—'}
                      </td>
                      <td className="table-cell hidden lg:table-cell">
                        <span className="inline-flex items-center rounded-full bg-navy-50 px-2.5 py-0.5 text-sm font-medium text-navy-800">
                          {group.requests.length}  {t('طلب')}
                          {group.pendingCount > 0 && group.pendingCount !== group.requests.length
                            ? ` · ${group.pendingCount} معلق`
                            : null}
                        </span>
                      </td>
                      <td className="table-cell font-medium">
                        {sumPaymentRequestAmounts(group.requests) ?? '—'}
                      </td>
                      <td className="table-cell hidden xl:table-cell text-sm">
                        {latestAt ? formatShipmentDateTime(latestAt) : '—'}
                      </td>
                      <td className="table-cell">
                        {pending.length > 0 ? (
                          <Can permission={PAYMENT_REQUESTS_UPDATE_PERMISSION}>
                            <button
                              type="button"
                              className="btn-primary btn-sm"
                              onClick={() => onMarkPaidAll(pending)}
                            >
                              {pending.length > 1
                                ? `سداد الكل (${pending.length})`
                                : t('علم كمسدد')}
                            </button>
                          </Can>
                        ) : (
                          <span className="text-xs text-slate-400">{t('لا طلبات معلقة')}</span>
                        )}
                      </td>
                    </tr>

                    {isOpen
                      ? group.requests.map((request) => {
                          const rowPending = request.status === 'pending'
                          return (
                            <tr key={request.id} className="table-row bg-white">
                              <td className="table-cell" />
                              <td className="table-cell" colSpan={2}>
                                <div className="pe-2">
                                  <button
                                    type="button"
                                    className="font-medium text-navy-700 hover:underline"
                                    onClick={() => onOpen(request)}
                                  >
                                    {chargeTypeDisplay(request) ?? `طلب #${request.id}`}
                                  </button>
                                  <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-500">
                                    <span>{t('نوع:')} {invoiceTypeDisplay(request) ?? '—'}</span>
                                    <span>{t('قسم:')} {sourceDepartmentDisplay(request) ?? '—'}</span>
                                    <span>{t('رفع:')} {uploadedByDisplay(request) ?? '—'}</span>
                                    {blNumberDisplay(request) ? (
                                      <span className="font-mono" dir="ltr">
                                        B/L {blNumberDisplay(request)}
                                      </span>
                                    ) : null}
                                    {secondaryBlNumberDisplay(request) ? (
                                      <span className="font-mono" dir="ltr">
                                        H B/L {secondaryBlNumberDisplay(request)}
                                      </span>
                                    ) : null}
                                  </div>
                                </div>
                              </td>
                              <td className="table-cell">{amountDisplay(request) ?? '—'}</td>
                              <td className="table-cell text-sm">
                                {formatShipmentDateTime(request.requested_at)}
                              </td>
                              <td className="table-cell">
                                <StatusBadge
                                  variant={rowPending ? 'warning' : 'success'}
                                  label={paymentRequestStatusLabel(request.status)}
                                />
                              </td>
                              <td className="table-cell">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <ViewInvoiceButton request={request} />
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
                              </td>
                            </tr>
                          )
                        })
                      : null}
                  </Fragment>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
