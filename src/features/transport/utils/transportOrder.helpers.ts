import type { TransportOrder, TransportOrderStatus } from '../types/transportOrder.type'

export function isTransportOrderEditable(status: TransportOrderStatus | string): boolean {
  return status === 'draft' || status === 'ready' || status === 'assigned'
}

export function isTransportOrderCancellable(status: TransportOrderStatus | string): boolean {
  return status !== 'completed' && status !== 'cancelled'
}

export function canMarkTransportOrderReady(status: TransportOrderStatus | string): boolean {
  return status === 'draft'
}

export function canDeleteTransportOrder(
  order: Pick<TransportOrder, 'status' | 'trips_count' | 'has_active_trip'>
): boolean {
  return order.status === 'draft' && !order.has_active_trip && !(order.trips_count && order.trips_count > 0)
}

export function isBelowContractMinimum(
  customerPrice: string | number | null | undefined,
  contractMinimum: string | number | null | undefined
): boolean {
  if (customerPrice == null || contractMinimum == null) return false
  const price = Number(customerPrice)
  const min = Number(contractMinimum)
  if (Number.isNaN(price) || Number.isNaN(min)) return false
  return price < min
}

export interface TransportOrderActionPermissions {
  canView: boolean
  canCreate: boolean
  canUpdate: boolean
  canAssign: boolean
  canCancel: boolean
}

export interface TransportOrderAvailableActions {
  canEdit: boolean
  canMarkReady: boolean
  canAssign: boolean
  canCancel: boolean
  canDelete: boolean
}

export function getTransportOrderAvailableActions(
  order: Pick<TransportOrder, 'status' | 'trips_count' | 'has_active_trip'>,
  permissions: TransportOrderActionPermissions
): TransportOrderAvailableActions {
  const { status } = order

  return {
    canEdit: permissions.canUpdate && isTransportOrderEditable(status),
    canMarkReady: permissions.canUpdate && canMarkTransportOrderReady(status),
    canAssign: permissions.canAssign && (status === 'ready' || status === 'assigned'),
    canCancel: permissions.canCancel && isTransportOrderCancellable(status),
    canDelete: permissions.canUpdate && canDeleteTransportOrder(order),
  }
}

export function formatTransportMoney(
  amount: string | number | null | undefined,
  currencyCode?: string | null
): string {
  if (amount === null || amount === undefined || amount === '') return '—'
  const numeric = typeof amount === 'number' ? amount : Number.parseFloat(String(amount))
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
