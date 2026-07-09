import { shipmentAttachmentsApi } from '../api/shipmentAttachments.api'
import { attachmentsApi } from '../api/attachments.api'
import type { ShipmentAttachmentFile } from '../types/shipmentAttachmentFile.type'

export async function uploadShipmentAttachments(
  shipmentId: number,
  attachments: ShipmentAttachmentFile[]
): Promise<void> {
  const withFiles = attachments.filter((a) => a.file)

  for (const item of withFiles) {
    await shipmentAttachmentsApi.create(shipmentId, {
      name: item.attachmentName.name_ar,
      attachment_id: item.attachment_name_id,
    })
    await attachmentsApi.upload({
      model_type: 'Shipment',
      model_id: shipmentId,
      file: item.file!,
    })
  }
}

export function validateRequiredAttachments(
  attachments: ShipmentAttachmentFile[]
): string | null {
  const missing = attachments.filter((a) => a.attachmentName.is_required && !a.file)
  if (missing.length === 0) return null
  return `يرجى رفع المرفقات المطلوبة: ${missing.map((a) => a.attachmentName.name_ar).join('، ')}`
}
