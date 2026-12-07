import { formatQty } from '@/features/transport/utils/shipmentLabels'
import { chargeHasInvoice } from '@/features/transport/utils/shipmentInvoiceAccess'
import type { Shipment } from '@/features/transport/types/shipment.type'
import type { PaymentRequest } from '../types/paymentRequest.type'
import { t } from '@/i18n/t'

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
  const fromRequest = request.charge_type?.name_ar?.trim() || request.charge_type?.name_en?.trim()
  if (fromRequest) return fromRequest
  const nested = request.shipment_charge?.charge_type
  const name = nested?.name_ar?.trim() || nested?.name_en?.trim()
  return name || null
}

export function amountDisplay(request: PaymentRequest): string | null {
  const amount = request.shipment_charge?.amount
  if (amount == null || amount === '') return null
  const currency = request.shipment_charge?.currency_code?.trim() || t('ر.س')
  const formatted = formatQty(amount)
  if (formatted === '—') return null
  return `${formatted} ${currency}`
}

/** Numeric charge amount for mark-paid payload; null if missing/invalid. */
export function paymentRequestAmountNumber(request: PaymentRequest): number | null {
  const raw = request.shipment_charge?.amount
  if (raw == null || raw === '') return null
  const n = typeof raw === 'string' ? Number(raw) : raw
  if (Number.isNaN(n) || n <= 0) return null
  return n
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

export function invoiceTypeDisplay(request: PaymentRequest): string | null {
  const fromInvoice =
    request.invoice_type?.name_ar?.trim() || request.invoice_type?.name_en?.trim()
  if (fromInvoice) return fromInvoice
  return chargeTypeDisplay(request)
}

export function sourceDepartmentDisplay(request: PaymentRequest): string | null {
  return (
    request.source_department?.name_ar?.trim() ||
    request.source_department?.name_en?.trim() ||
    request.source_department?.code?.trim() ||
    request.shipment_charge?.source_department?.name_ar?.trim() ||
    null
  )
}

export function uploadedByDisplay(request: PaymentRequest): string | null {
  if (request.uploaded_by_user?.name?.trim()) return request.uploaded_by_user.name.trim()
  const uploadedBy = request.uploaded_by
  if (uploadedBy && typeof uploadedBy === 'object' && uploadedBy.name?.trim()) {
    return uploadedBy.name.trim()
  }
  return request.shipment_charge?.created_by_user?.name?.trim() || null
}

export function blNumberDisplay(request: PaymentRequest): string | null {
  return (
    request.bl_number?.trim() ||
    request.shipment?.bl_number?.trim() ||
    null
  )
}

export function secondaryBlNumberDisplay(request: PaymentRequest): string | null {
  return (
    request.secondary_bl_number?.trim() ||
    request.shipment?.secondary_bl_number?.trim() ||
    null
  )
}

export function hasInvoiceFile(request: PaymentRequest): boolean {
  return chargeHasInvoice(request.shipment_charge ?? undefined)
}

export interface PaymentRequestShipmentGroup {
  key: string
  shipmentId: number | null
  requests: PaymentRequest[]
  pendingCount: number
}

export function groupPaymentRequestsByShipment(
  requests: PaymentRequest[]
): PaymentRequestShipmentGroup[] {
  const map = new Map<string, PaymentRequest[]>()

  for (const request of requests) {
    const shipmentId = paymentRequestShipmentId(request)
    const key =
      shipmentId != null
        ? `shipment-${shipmentId}`
        : `orphan-${request.id}`
    const list = map.get(key)
    if (list) list.push(request)
    else map.set(key, [request])
  }

  return [...map.entries()].map(([key, groupRequests]) => {
    const shipmentId = paymentRequestShipmentId(groupRequests[0])
    return {
      key,
      shipmentId,
      requests: groupRequests,
      pendingCount: groupRequests.filter((r) => r.status === 'pending').length,
    }
  })
}

export function sumPaymentRequestAmounts(requests: PaymentRequest[]): string | null {
  let total = 0
  let currency = t('ر.س')
  let counted = 0

  for (const request of requests) {
    const raw = request.shipment_charge?.amount
    if (raw == null || raw === '') continue
    const n = typeof raw === 'string' ? Number(raw) : raw
    if (Number.isNaN(n)) continue
    total += n
    counted += 1
    const code = request.shipment_charge?.currency_code?.trim()
    if (code) currency = code
  }

  if (counted === 0) return null
  return `${formatQty(total)} ${currency}`
}

