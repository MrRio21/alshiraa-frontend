import type { ShipmentDocument } from '@/features/shipments/types/clearanceWorkflow.type'
import { documentTypeLabel } from '../hooks/useTransportDocumentTypes'
import { OTHER_ATTACHMENT_TYPE_CODE } from '../types/transportShipment.type'
import { t } from '@/i18n/t'

/** Display name of a shipment file: the typed title for extra files, else its document type. */
export function shipmentDocumentName(document: ShipmentDocument): string {
  if (document.document_type?.code === OTHER_ATTACHMENT_TYPE_CODE && document.title?.trim()) {
    return document.title.trim()
  }
  if (document.document_type) return documentTypeLabel(document.document_type)
  return document.title?.trim() || document.original_name || t('مرفق')
}
