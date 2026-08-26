import { getMyShipmentOpenPath } from '@/features/shipments/utils/shipmentWorkflow'
import { representativeShipmentPath } from '@/features/shipments/utils/representativeQueue'
import type { ShipmentStage } from '@/features/shipments/types/shipment.type'
import type { AppNotification } from '../types/notification.type'

function numericId(value: unknown): number | null {
  if (typeof value === 'number' && value > 0) return value
  if (typeof value === 'string' && /^\d+$/.test(value) && Number(value) > 0) {
    return Number(value)
  }
  return null
}

function relatedLooksLikePaymentRequest(relatedType: string | null | undefined): boolean {
  if (!relatedType) return false
  const normalized = relatedType.toLowerCase().replace(/\\/g, '/')
  return normalized.includes('paymentrequest') || normalized.includes('payment_request')
}

export function shipmentIdFromNotification(notification: AppNotification): number | null {
  const action = notification.action
  if (typeof action?.shipment_id === 'number' && action.shipment_id > 0) return action.shipment_id
  if (typeof notification.shipment_id === 'number' && notification.shipment_id > 0) {
    return notification.shipment_id
  }
  if (action?.type === 'shipment' && typeof action.id === 'number' && action.id > 0) {
    return action.id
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

const REPRESENTATIVE_WORK_AVAILABLE = 'shipment_representative_work_available'
const DELIVERY_ORDER_LINKED = 'delivery_order_linked'
const REPRESENTATIVE_WORK_COMPLETED = 'representative_work_completed'

function isRepresentativeWorkEvent(eventType: string): boolean {
  return (
    eventType === REPRESENTATIVE_WORK_AVAILABLE ||
    eventType === DELIVERY_ORDER_LINKED ||
    eventType === REPRESENTATIVE_WORK_COMPLETED
  )
}

function followUpShipmentPath(shipmentId: number): string {
  return getMyShipmentOpenPath({ id: shipmentId, current_stage: 'follow_up' as ShipmentStage })
}

export function pathForNotification(
  notification: AppNotification,
  options?: {
    canOpenPaymentRequests?: boolean
    openRepresentativeWork?: boolean
  }
): string | null {
  const paymentRequestId = paymentRequestIdFromNotification(notification)
  const shipmentId = shipmentIdFromNotification(notification)

  if (notification.event_type === 'payment_request_created') {
    if (options?.canOpenPaymentRequests) {
      return accountsPaymentRequestPath(paymentRequestId)
    }
    if (shipmentId && options?.openRepresentativeWork) {
      return representativeShipmentPath(shipmentId)
    }
    if (shipmentId) {
      return followUpShipmentPath(shipmentId)
    }
    return accountsPaymentRequestPath(paymentRequestId)
  }

  if (
    notification.event_type === 'payment_request_paid' ||
    notification.event_type === 'payment_request_cancelled'
  ) {
    if (shipmentId && options?.openRepresentativeWork) {
      return representativeShipmentPath(shipmentId)
    }
    if (shipmentId) {
      return followUpShipmentPath(shipmentId)
    }
    if (options?.canOpenPaymentRequests) {
      return accountsPaymentRequestPath(paymentRequestId)
    }
  }

  if (isPaymentRequestNotification(notification) && options?.canOpenPaymentRequests) {
    return accountsPaymentRequestPath(paymentRequestId)
  }

  if (shipmentId && options?.openRepresentativeWork && isRepresentativeWorkEvent(notification.event_type)) {
    return representativeShipmentPath(shipmentId)
  }

  if (shipmentId && options?.openRepresentativeWork) {
    return representativeShipmentPath(shipmentId)
  }

  if (shipmentId) {
    return followUpShipmentPath(shipmentId)
  }

  if (isPaymentRequestNotification(notification)) {
    return accountsPaymentRequestPath(paymentRequestId)
  }

  return null
}
