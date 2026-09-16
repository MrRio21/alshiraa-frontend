import { t } from '@/i18n/t'
import { formatPlanningPointLabel, formatTransportMoney } from './transportOrder.helpers'
import type { TransportOrderContainer } from '../types/transportOrder.type'

/**
 * Phase 2 assignment decision:
 * The current fleet-only "تعيين النقل" flow is kept only when the container
 * already has a customer_price. Creating or advancing a trip without a
 * per-container price would bypass the new backend rule
 * (`container_customer_price_required`). Until Phase 3 dispatch, the old
 * action is blocked with CONTAINER_ASSIGNMENT_BLOCKED_MESSAGE.
 */
export const CONTAINER_ASSIGNMENT_BLOCKED_MESSAGE =
  'سيتم تجهيز النقل بعد استكمال بيانات الحاوية'

export const CONTAINER_PRICE_MISSING_LABEL = 'السعر غير محدد'

export const CONTAINER_ORDER_DEFAULTS_LABEL = 'بيانات أمر النقل'

export const CONTAINER_OVERRIDDEN_LABEL = 'بيانات مخصصة'

const CONTAINER_LOCKED_STATUSES = new Set([
  'moving',
  'heading_to_pickup',
  'in_transit',
  'at_pickup',
  'loaded',
  'port_exited',
  'arrived',
  'at_yard',
  'delivered',
  'completed',
])

export function containerCustomerPriceValue(
  price: string | number | null | undefined
): number | null {
  if (price == null || price === '') return null
  const numeric = typeof price === 'number' ? price : Number.parseFloat(String(price))
  if (!Number.isFinite(numeric) || numeric <= 0) return null
  return numeric
}

export function hasContainerCustomerPrice(
  container: Pick<TransportOrderContainer, 'customer_price'> | null | undefined
): boolean {
  return containerCustomerPriceValue(container?.customer_price) != null
}

export function formatContainerCustomerPrice(
  price: string | number | null | undefined,
  currencyCode?: string | null
): string {
  if (containerCustomerPriceValue(price) == null) return t(CONTAINER_PRICE_MISSING_LABEL)
  return formatTransportMoney(price, currencyCode)
}

export function containerUsesOrderDefaults(
  container: Pick<
    TransportOrderContainer,
    'pickup' | 'delivery' | 'uses_order_receiver_defaults'
  > | null | undefined
): boolean {
  const pickupDefault = container?.pickup?.uses_order_defaults !== false
  const deliveryDefault = container?.delivery?.uses_order_defaults !== false
  const receiverDefault = container?.uses_order_receiver_defaults !== false
  return pickupDefault && deliveryDefault && receiverDefault
}

export function containerPlanningSourceLabel(
  container: Pick<
    TransportOrderContainer,
    'pickup' | 'delivery' | 'uses_order_receiver_defaults'
  > | null | undefined
): string {
  return containerUsesOrderDefaults(container)
    ? t(CONTAINER_ORDER_DEFAULTS_LABEL)
    : t(CONTAINER_OVERRIDDEN_LABEL)
}

export function containerOperationalStatus(
  container: Pick<TransportOrderContainer, 'operational_status'> | null | undefined,
  fallback?: string | null
): string {
  return (container?.operational_status || fallback || 'unplanned').trim() || 'unplanned'
}

export function isContainerPlanningLocked(status: string | null | undefined): boolean {
  if (!status) return false
  return CONTAINER_LOCKED_STATUSES.has(status)
}

export function canEditContainerPlanning(
  canUpdate: boolean,
  status: string | null | undefined
): boolean {
  return canUpdate && !isContainerPlanningLocked(status)
}

export function canEditContainerPrice(
  canSetPrice: boolean,
  status: string | null | undefined,
  apiFlag?: boolean | null
): boolean {
  if (!canSetPrice) return false
  if (apiFlag === false) return false
  if (apiFlag === true) return true
  return !isContainerPlanningLocked(status)
}

export function containerNeedsPriceBeforeDispatch(
  container: Pick<TransportOrderContainer, 'customer_price'> | null | undefined
): boolean {
  return !hasContainerCustomerPrice(container)
}

export function containerNeedsPlanningBeforeDispatch(
  container: Pick<TransportOrderContainer, 'pickup' | 'delivery'> | null | undefined
): boolean {
  return !container?.pickup?.city_id || !container?.delivery?.city_id
}

export function formatContainerDestination(
  container: Pick<TransportOrderContainer, 'delivery'> | null | undefined
): string {
  return formatPlanningPointLabel(container?.delivery)
}

export function formatContainerReceiver(
  container: Pick<TransportOrderContainer, 'receiver_name' | 'receiver_phone'> | null | undefined
): string {
  const name = container?.receiver_name?.trim() || ''
  const phone = container?.receiver_phone?.trim() || ''
  if (!name && !phone) return '—'
  if (name && phone) return `${name} · ${phone}`
  return name || phone
}
