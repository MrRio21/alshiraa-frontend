import { API_CONFIG } from '@/lib/apiConfig'
import { shipmentAttachmentsApi } from '../api/shipmentAttachments.api'
import type { Attachment, ShipmentAttachment } from '../types/shipment.type'

/** Backend enforces globally-unique shipment_attachments.name — use a stable per-shipment key. */
export function buildShipmentAttachmentName(
  shipmentId: number,
  attachmentNameId: number
): string {
  return `shipment-${shipmentId}-attachment-${attachmentNameId}`
}

export async function ensureShipmentAttachmentRecord(
  shipmentId: number,
  attachmentNameId: number
): Promise<ShipmentAttachment> {
  const existing = await shipmentAttachmentsApi.listRecords(shipmentId)
  const found = existing.find((record) => record.attachment_id === attachmentNameId)
  if (found) return found

  return shipmentAttachmentsApi.create(shipmentId, {
    name: buildShipmentAttachmentName(shipmentId, attachmentNameId),
    attachment_id: attachmentNameId,
  })
}

export function resolveStorageFileUrl(filePath: string): string {
  const apiBase =
    import.meta.env.VITE_API_URL ||
    import.meta.env.VITE_API_BASE_URL ||
    API_CONFIG.baseURL
  const appBase = apiBase.replace(/\/api\/v1\/?$/, '')
  const normalized = filePath.replace(/^public\//, '').replace(/^storage\//, '')
  return `${appBase}/storage/${normalized}`
}

export function mapAttachmentToShipmentFile(
  attachment: Attachment
): NonNullable<ShipmentAttachment['file']> {
  const filePath = attachment.file_path ?? ''
  const fileName =
    attachment.file_name ?? (filePath ? filePath.split('/').pop() ?? 'file' : 'file')

  return {
    id: attachment.id,
    file_name: fileName,
    file_url: attachment.file_url ?? (filePath ? resolveStorageFileUrl(filePath) : ''),
    file_size: attachment.file_size ?? 0,
  }
}

export function mergeShipmentAttachmentsWithFiles(
  records: ShipmentAttachment[],
  files: Attachment[],
  shipmentId: number
): ShipmentAttachment[] {
  const shipmentFiles = files.filter(
    (file) => file.model_type === 'Shipment' && file.model_id === shipmentId
  )

  return records.map((record) => {
    const linkedFile = shipmentFiles.find(
      (file) => file.document_type === String(record.attachment_id)
    )

    return linkedFile
      ? { ...record, file: mapAttachmentToShipmentFile(linkedFile) }
      : record
  })
}
