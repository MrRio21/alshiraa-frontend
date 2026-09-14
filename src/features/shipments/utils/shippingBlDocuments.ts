import type { Shipment, ShippingBlDocument } from '../types/shipment.type'
import { isContainerReturnEirDocument, isDeliveryOrderInvoiceDocument } from './representativeQueue'

function asDocument(value: unknown): ShippingBlDocument | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Partial<ShippingBlDocument>
  const id = Number(raw.id)
  if (!Number.isFinite(id) || id < 1) return null
  return { ...raw, id } as ShippingBlDocument
}

/** Incoming shipping B/L files from reception — excludes representative attachments. */
export function resolveShippingBlDocuments(
  shipment?: Pick<Shipment, 'shipping_bl_documents'> | null
): ShippingBlDocument[] {
  if (!shipment || !Array.isArray(shipment.shipping_bl_documents)) return []
  return shipment.shipping_bl_documents
    .map(asDocument)
    .filter((doc): doc is ShippingBlDocument => doc != null)
    .filter((doc) => !isDeliveryOrderInvoiceDocument(doc) && !isContainerReturnEirDocument(doc))
}

export function shippingBlFileUrl(doc: ShippingBlDocument): string | null {
  const url = doc.file_url?.trim()
  return url || null
}

export function shippingBlCanOpen(doc: ShippingBlDocument): boolean {
  return Number.isFinite(doc.id) && doc.id > 0
}

export function shippingBlFileName(doc: ShippingBlDocument, index: number): string {
  return doc.original_name?.trim() || `ملف بوليصة الشحن ${index + 1}`
}
