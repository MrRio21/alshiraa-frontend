import { formatQty } from '@/features/shipments/utils/shipmentLabels'
import { chargeHasInvoice } from '@/features/shipments/utils/followUpWorkspace'
import type { Shipment } from '@/features/shipments/types/shipment.type'
import type { PaymentRequest } from '../types/paymentRequest.type'

export function paymentRequestShipmentId(request: PaymentRequest): number | null {
  const id = request.shipment_id ?? request.shipment_charge?.shipment_id
  return typeof id === 'number' && id > 0 ? id : null
}

export function paymentRequestChargeId(request: PaymentRequest): number | null {
  const id = request.shipment_charge_id ?? request.shipment_charge?.id
  return typeof id === 'number' && id > 0 ? id : null
}

export function clientDisplayName(
  request: PaymentRequest,
  shipment?: Shipment | null
): string | null {
  const fromRequest =
    request.client?.name_ar?.trim() ||
    request.client?.name?.trim() ||
    request.client?.name_en?.trim()
  if (fromRequest) return fromRequest

  const fromShipment =
    shipment?.client?.name_ar?.trim() || shipment?.client?.name_en?.trim()
  return fromShipment || null
}

export function transactionNumberDisplay(
  request: PaymentRequest,
  shipment?: Shipment | null
): string | null {
  const fromRequest = request.transaction_number?.trim()
  if (fromRequest) return fromRequest
  const fromShipment = shipment?.transaction_number?.trim()
  return fromShipment || null
}

export function chargeTypeDisplay(request: PaymentRequest): string | null {
  const type = request.shipment_charge?.charge_type
  const name = type?.name_ar?.trim() || type?.name_en?.trim()
  return name || null
}

export function amountDisplay(request: PaymentRequest): string | null {
  const amount = request.shipment_charge?.amount
  if (amount == null || amount === '') return null
  const currency = request.shipment_charge?.currency_code?.trim() || 'ر.س'
  const formatted = formatQty(amount)
  if (formatted === '—') return null
  return `${formatted} ${currency}`
}

export function invoiceNumberDisplay(request: PaymentRequest): string | null {
  return request.shipment_charge?.invoice_number?.trim() || null
}

export function issuerDisplay(request: PaymentRequest): string | null {
  return request.shipment_charge?.issuer_name?.trim() || null
}

export function requestedByDisplay(request: PaymentRequest): string | null {
  return request.requested_by_user?.name?.trim() || null
}

export function hasInvoiceFile(request: PaymentRequest): boolean {
  return chargeHasInvoice(request.shipment_charge ?? undefined)
}
