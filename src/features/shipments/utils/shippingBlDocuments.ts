import type { Shipment, ShippingBlDocument } from '../types/shipment.type'

function asDocument(value: unknown): ShippingBlDocument | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Partial<ShippingBlDocument>
  const id = Number(raw.id)
  if (!Number.isFinite(id) || id < 1) return null
  return { ...raw, id }
}

export function resolveShippingBlDocuments(
  shipment?: Pick<Shipment, 'shipping_bl_documents' | 'shipping_bl_document'> | null
): ShippingBlDocument[] {
  if (!shipment) return []
  const raw = shipment.shipping_bl_documents ?? shipment.shipping_bl_document
  if (Array.isArray(raw)) {
    return raw.map(asDocument).filter((doc): doc is ShippingBlDocument => doc != null)
  }
  const single = asDocument(raw)
  return single ? [single] : []
}

export function shippingBlFileUrl(doc: ShippingBlDocument): string | null {
  const url = doc.file_url?.trim() || doc.url?.trim() || doc.download_url?.trim()
  return url || null
}

export function shippingBlFileName(doc: ShippingBlDocument, index: number): string {
  return doc.original_name?.trim() || doc.document_type?.name_ar?.trim() || `ملف بوليصة الشحن ${index + 1}`
}
