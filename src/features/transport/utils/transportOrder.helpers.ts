import type {
  TransportOrder,
  TransportOrderCitySummary,
  TransportOrderStatus,
} from '../types/transportOrder.type'
import { getDateLocale } from '@/i18n/locale'

export function isOperationalTransportOrder(status: TransportOrderStatus | string): boolean {
  return status !== 'cancelled'
}

export function findActiveTransportOrder(
  orders: TransportOrder[] | null | undefined
): TransportOrder | null {
  if (!orders?.length) return null
  return orders.find((order) => isOperationalTransportOrder(order.status)) ?? null
}

export function formatTransportCityName(
  city?: TransportOrderCitySummary | { name_ar?: string | null; name_en?: string | null } | null
): string | null {
  if (!city) return null
  return city.name_ar?.trim() || city.name_en?.trim() || null
}

export function formatPlanningLocationName(location?: {
  name?: string | null
  name_ar?: string | null
  name_en?: string | null
  location_code?: string | null
} | null): string | null {
  if (!location) return null
  return (
    location.name?.trim() ||
    location.name_ar?.trim() ||
    location.name_en?.trim() ||
    location.location_code?.trim() ||
    null
  )
}

/** Prefer the explicit location_id, then the nested location object returned by the API. */
export function planningPointLocationId(
  point?: {
    location_id?: number | null
    location?: { id?: number | null } | null
  } | null
): number | null {
  const id = point?.location_id ?? point?.location?.id ?? null
  return id != null && id > 0 ? id : null
}

export function planningLocationSelectFallback(
  location?: {
    id?: number | null
    name?: string | null
    name_ar?: string | null
    name_en?: string | null
    location_code?: string | null
  } | null
): { id: number; name: string } | null {
  if (!location?.id || location.id <= 0) return null
  return {
    id: location.id,
    name: formatPlanningLocationName(location) || String(location.id),
  }
}

export function formatPlanningPointLabel(
  point?: {
    city?: TransportOrderCitySummary | null
    location?: {
      name?: string | null
      name_ar?: string | null
      name_en?: string | null
      location_code?: string | null
    } | null
  } | null,
  fallbackCity?: TransportOrderCitySummary | null
): string {
  const city = formatTransportCityName(point?.city ?? fallbackCity)
  const location = formatPlanningLocationName(point?.location)
  return [city, location].filter(Boolean).join(' — ') || '—'
}

export function isTransportOrderEditable(status: TransportOrderStatus | string): boolean {
  return status === 'draft' || status === 'ready' || status === 'assigned'
}

/** Backend still allows default pickup/delivery/receiver edits until completed or cancelled. */
export function canEditTransportOrderDefaults(status: TransportOrderStatus | string): boolean {
  return status !== 'completed' && status !== 'cancelled'
}

/** Customer price may be set/updated while the order is still editable. Finance-only. */
export function canEditTransportOrderCustomerPrice(status: TransportOrderStatus | string): boolean {
  return isTransportOrderEditable(status)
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
  canEditDefaults: boolean
  canMarkReady: boolean
  canAssign: boolean
  canCancel: boolean
  canDelete: boolean
}

export function getTransportOrderAvailableActions(
  order: Pick<TransportOrder, 'status' | 'trips_count' | 'has_active_trip' | 'has_started_trip'>,
  permissions: TransportOrderActionPermissions
): TransportOrderAvailableActions {
  const { status } = order

  return {
    canEdit: permissions.canUpdate && isTransportOrderEditable(status),
    canEditDefaults: permissions.canUpdate && canEditTransportOrderDefaults(status),
    canMarkReady: permissions.canUpdate && canMarkTransportOrderReady(status),
    canAssign: permissions.canAssign && (status === 'ready' || status === 'assigned'),
    // A trip that moved or finished blocks cancelling (enforced by the API too).
    canCancel: permissions.canCancel && isTransportOrderCancellable(status) && order.has_started_trip !== true,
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
  const formatted = numeric.toLocaleString(getDateLocale(), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return currencyCode ? `${formatted} ${currencyCode}` : formatted
}

export function formatTransportDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString(getDateLocale(), {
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
  return date.toLocaleDateString(getDateLocale(), {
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
