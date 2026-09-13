import { attachmentsApi } from '../api/attachments.api'
import { ensureShipmentAttachmentRecord } from './shipmentAttachmentUtils'
import { getErrorMessage } from '@/lib/axios'
import type { ShipmentAttachmentFile } from '../types/shipmentAttachmentFile.type'
import { t } from '@/i18n/t'

export async function uploadShipmentAttachments(
  shipmentId: number,
  attachments: ShipmentAttachmentFile[]
): Promise<{ uploaded: number; failed: string[] }> {
  const withFiles = attachments.filter((a) => a.file)
  const failed: string[] = []
  let uploaded = 0

  if (withFiles.length === 0) {
    return { uploaded, failed }
  }

  for (const item of withFiles) {
    const label = item.attachmentName.name_ar

    try {
      await ensureShipmentAttachmentRecord(shipmentId, item.attachment_name_id)

      await attachmentsApi.upload({
        model_type: 'Shipment',
        model_id: shipmentId,
        file: item.file!,
        document_type: String(item.attachment_name_id),
      })

      uploaded += 1
    } catch (error) {
      failed.push(`${label}: ${getErrorMessage(error, t('فشل الرفع'))}`)
    }
  }

  return { uploaded, failed }
}

export function validateRequiredAttachments(
  attachments: ShipmentAttachmentFile[]
): string | null {
  const missing = attachments.filter((a) => a.attachmentName.is_required && !a.file)
  if (missing.length === 0) return null
  return `يرجى رفع المرفقات المطلوبة: ${missing.map((a) => a.attachmentName.name_ar).join('، ')}`
}
