import {
  TransportBillingStatus,
  TransportOrderStatus,
  type TransportOrder,
  type TransportOrderBillingSummary,
} from '../types/transportOrder.type'

export function isTransportOrderEditable(status: TransportOrderStatus): boolean {
  return (
    status === TransportOrderStatus.Draft ||
    status === TransportOrderStatus.Ready ||
    status === TransportOrderStatus.Assigned
  )
}

export function isTransportOrderCancellable(status: TransportOrderStatus): boolean {
  return status !== TransportOrderStatus.Completed && status !== TransportOrderStatus.Cancelled
}

export function canMarkTransportOrderReady(status: TransportOrderStatus): boolean {
  return status === TransportOrderStatus.Draft
}

export interface TransportOrderActionPermissions {
  canView: boolean
  canCreate: boolean
  canUpdate: boolean
  canAssign: boolean
  canCancel: boolean
  canViewBilling: boolean
}

export interface TransportOrderAvailableActions {
  canEdit: boolean
  canMarkReady: boolean
  canAssign: boolean
  canCancel: boolean
  canViewBilling: boolean
  canEvaluateBilling: boolean
}

export function getTransportOrderAvailableActions(
  order: Pick<TransportOrder, 'status' | 'billing_status'>,
  permissions: TransportOrderActionPermissions
): TransportOrderAvailableActions {
  const { status, billing_status: billingStatus } = order

  return {
    canEdit: permissions.canUpdate && isTransportOrderEditable(status),
    canMarkReady: permissions.canUpdate && canMarkTransportOrderReady(status),
    canAssign: permissions.canAssign && isTransportOrderEditable(status),
    canCancel: permissions.canCancel && isTransportOrderCancellable(status),
    canViewBilling: permissions.canViewBilling,
    canEvaluateBilling:
      permissions.canUpdate && billingStatus !== TransportBillingStatus.Invoiced,
  }
}

export function formatTransportMoney(
  amount: string | number | null | undefined,
  currencyCode?: string | null
): string {
  if (amount === null || amount === undefined || amount === '') return '—'
  const numeric = typeof amount === 'number' ? amount : Number.parseFloat(amount)
  if (Number.isNaN(numeric)) return '—'
  const formatted = numeric.toLocaleString('ar-SA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return currencyCode ? `${formatted} ${currencyCode}` : formatted
}

export function formatTransportDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('ar-SA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatTransportDate(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('ar-SA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function toDatetimeLocalValue(value: string | null | undefined): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function fromDatetimeLocalValue(value: string): string | null {
  if (!value.trim()) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export function billingSummaryIsReady(summary: TransportOrderBillingSummary | undefined): boolean {
  return summary?.status === 'ready'
}

export function extractCancellationReason(notes: string | null | undefined): string | null {
  if (!notes) return null
  const match = notes.match(/^Cancelled:\s*(.+?)(?:\n\n|$)/s)
  return match?.[1]?.trim() ?? null
}
