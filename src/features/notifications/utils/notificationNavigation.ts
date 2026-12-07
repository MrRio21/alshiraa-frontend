import { workQueueShipmentPath } from '@/features/transport/utils/transportSession'
import type { AppNotification } from '../types/notification.type'

function numericId(value: unknown): number | null {
  if (typeof value === 'number' && value > 0) return value
  if (typeof value === 'string' && /^\d+$/.test(value) && Number(value) > 0) {
    return Number(value)
  }
  return null
}

function relatedLooksLike(relatedType: string | null | undefined, needles: string[]): boolean {
  if (!relatedType) return false
  const normalized = relatedType.toLowerCase().replace(/\\/g, '/')
  return needles.some((needle) => normalized.includes(needle))
}

function relatedLooksLikePaymentRequest(relatedType: string | null | undefined): boolean {
  return relatedLooksLike(relatedType, ['paymentrequest', 'payment_request'])
}

function relatedLooksLikeTransportExpense(relatedType: string | null | undefined): boolean {
  return relatedLooksLike(relatedType, ['transportexpense', 'transport_expense'])
}

export function isTransportExpenseNotification(notification: AppNotification): boolean {
  if (notification.event_type === 'expense_submitted') return true
  if (notification.action?.type === 'transport_expense') return true
  return relatedLooksLikeTransportExpense(notification.related_type)
}

export function financeTransportExpensePath(): string {
  return '/finance/transport-expenses'
}

function stringMeta(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed || null
}

export function shipmentIdFromNotification(notification: AppNotification): number | null {
  const action = notification.action
  const fromFields =
    numericId(action?.shipment_id) ??
    numericId(notification.shipment_id) ??
    numericId(notification.meta?.shipment_id)
  if (fromFields) return fromFields
  if (action?.type === 'shipment') {
    return numericId(action.id)
  }
  return null
}

export function paymentRequestIdFromNotification(notification: AppNotification): number | null {
  const action = notification.action
  if (action?.type === 'payment_request') {
    const fromAction = numericId(action.id)
    if (fromAction) return fromAction
  }
  if (relatedLooksLikePaymentRequest(notification.related_type)) {
    return numericId(notification.related_id)
  }
  return null
}

export function isPaymentRequestNotification(notification: AppNotification): boolean {
  return (
    notification.event_type.startsWith('payment_request_') ||
    paymentRequestIdFromNotification(notification) != null
  )
}

export function accountsPaymentRequestPath(paymentRequestId?: number | null): string {
  if (paymentRequestId && paymentRequestId > 0) {
    return `/finance/payment-requests?request=${paymentRequestId}`
  }
  return '/finance/payment-requests'
}

export function tripIdFromNotification(notification: AppNotification): number | null {
  const action = notification.action
  if (action?.type === 'transport_trip' || action?.type === 'trip') {
    const fromType = numericId(action.id)
    if (fromType) return fromType
  }
  const fromAction =
    numericId(action?.trip_id) ??
    numericId(action?.transport_trip_id) ??
    numericId(notification.meta?.trip_id) ??
    numericId(notification.meta?.transport_trip_id)
  if (fromAction) return fromAction
  if (relatedLooksLike(notification.related_type, ['transporttrip', 'transport_trip'])) {
    return numericId(notification.related_id)
  }
  return null
}

export function transportOrderIdFromNotification(notification: AppNotification): number | null {
  const action = notification.action
  if (action?.type === 'transport_order') {
    const fromType = numericId(action.id)
    if (fromType) return fromType
  }
  const fromAction =
    numericId(action?.transport_order_id) ??
    numericId(action?.order_id) ??
    numericId(notification.meta?.transport_order_id) ??
    numericId(notification.meta?.order_id)
  if (fromAction) return fromAction
  if (relatedLooksLike(notification.related_type, ['transportorder', 'transport_order'])) {
    return numericId(notification.related_id)
  }
  return null
}

function stageFromNotification(notification: AppNotification): string | null {
  const candidates = [
    notification.action?.to_stage,
    notification.action?.stage,
    notification.action?.current_stage,
    notification.meta?.to_stage,
    notification.meta?.stage,
    notification.meta?.current_stage,
  ]
  for (const candidate of candidates) {
    const value = stringMeta(candidate)
    if (value) return value.toLowerCase()
  }
  return null
}

export function isTransportHandoffNotification(notification: AppNotification): boolean {
  const event = notification.event_type.toLowerCase()
  if (
    event === 'shipment_ready_for_transport' ||
    event.includes('transferred_to_transport') ||
    event.includes('transfer_to_transport')
  ) {
    return true
  }
  return stageFromNotification(notification) === 'transport'
}

/** Shipment-level events open the transport shipment page. */
function shipmentPath(shipmentId: number): string {
  return `/transport/shipments/${shipmentId}/edit`
}

function isCurrentTransportEvent(eventType: string): boolean {
  const event = eventType.toLowerCase()
  return (
    event.startsWith('transport_order_') ||
    event.startsWith('transport_trip_') ||
    event === 'transport_status_changed'
  )
}

function transportOperationalPath(notification: AppNotification): string | null {
  const tripId = tripIdFromNotification(notification)
  if (tripId) return `/transport/trips/${tripId}`
  const orderId = transportOrderIdFromNotification(notification)
  if (orderId) return `/transport/orders/${orderId}`
  const shipmentId = shipmentIdFromNotification(notification)
  if (shipmentId || isTransportHandoffNotification(notification)) {
    return workQueueShipmentPath(shipmentId, notification.transaction_number)
  }
  return null
}

/** Container return-deadline reminders (e.g. `container_return_deadline_due_soon`). */
export function isContainerReturnNotification(notification: AppNotification): boolean {
  const event = notification.event_type.toLowerCase()
  return event.startsWith('container_return_deadline_') || event === 'container_empty_returned'
}

export function containerReturnPathFromNotification(notification: AppNotification): string | null {
  const shipmentId =
    shipmentIdFromNotification(notification) ??
    numericId(notification.action?.id)
  if (!shipmentId) return null
  return `/transport/shipments/${shipmentId}/edit`
}

export function pathForNotification(
  notification: AppNotification,
  options?: {
    canOpenPaymentRequests?: boolean
    canOpenFinanceTransportExpenses?: boolean
    openTransportWork?: boolean
    canOpenTransportWorkQueue?: boolean
  }
): string | null {
  const paymentRequestId = paymentRequestIdFromNotification(notification)
  const shipmentId = shipmentIdFromNotification(notification)

  // Driver notifications open the trip in "My trips".
  if (notification.action?.type === 'driver_trip') {
    const tripId = numericId(notification.action.id)
    return tripId ? `/driver/trips/${tripId}` : '/driver/trips'
  }

  if (isContainerReturnNotification(notification)) {
    const returnPath = containerReturnPathFromNotification(notification)
    if (returnPath) return returnPath
  }

  if (isTransportExpenseNotification(notification)) {
    if (options?.openTransportWork) {
      const tripPath = transportOperationalPath(notification)
      if (tripPath) return tripPath
    }
    if (options?.canOpenFinanceTransportExpenses) {
      return financeTransportExpensePath()
    }
    const tripPath = transportOperationalPath(notification)
    if (tripPath) return tripPath
  }

  if (notification.event_type === 'payment_request_created') {
    if (options?.canOpenPaymentRequests) {
      return accountsPaymentRequestPath(paymentRequestId)
    }
    if (shipmentId) {
      return shipmentPath(shipmentId)
    }
    return accountsPaymentRequestPath(paymentRequestId)
  }

  if (
    notification.event_type === 'payment_request_paid' ||
    notification.event_type === 'payment_request_cancelled'
  ) {
    if (shipmentId) {
      return shipmentPath(shipmentId)
    }
    if (options?.canOpenPaymentRequests) {
      return accountsPaymentRequestPath(paymentRequestId)
    }
  }

  if (isPaymentRequestNotification(notification) && options?.canOpenPaymentRequests) {
    return accountsPaymentRequestPath(paymentRequestId)
  }

  if (options?.openTransportWork) {
    const transportPath = transportOperationalPath(notification)
    if (transportPath) return transportPath
  }

  if (shipmentId && isCurrentTransportEvent(notification.event_type)) {
    return shipmentPath(shipmentId)
  }

  if (options?.canOpenTransportWorkQueue && isTransportHandoffNotification(notification)) {
    return workQueueShipmentPath(shipmentId, notification.transaction_number)
  }

  if (shipmentId) {
    return shipmentPath(shipmentId)
  }

  if (isPaymentRequestNotification(notification)) {
    return accountsPaymentRequestPath(paymentRequestId)
  }

  return null
}
