import { shipmentDocumentService } from '../api/clearanceWorkflowServices'
import { getErrorMessage } from '@/lib/axios'
import { SHIPMENT_DOCUMENT_MAX_BYTES } from './clearanceWorkflowLabels'
import type { ShipmentDocument } from '../types/clearanceWorkflow.type'
import { t } from '@/i18n/t'

export type WizardDocumentStatus = 'pending' | 'uploading' | 'uploaded' | 'failed'

export interface WizardDocumentSlot {
  localId: string
  document_type_id: number
  typeName: string
  file: File | null
  fileName?: string | null
  originalFileName?: string | null
  is_client_visible: boolean
  status: WizardDocumentStatus
  error?: string | null
  uploadedId?: number
  /** Existing nested document kept until the replacement upload succeeds. */
  replacesUploadedId?: number
}

export function newWizardDocumentLocalId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `doc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function existingDocumentToSlot(doc: ShipmentDocument): WizardDocumentSlot {
  return {
    localId: `existing-${doc.id}`,
    document_type_id: doc.document_type_id,
    typeName: doc.document_type?.name_ar ?? `#${doc.document_type_id}`,
    file: null,
    fileName: doc.original_name,
    originalFileName: doc.original_name,
    is_client_visible: doc.is_client_visible,
    status: 'uploaded',
    uploadedId: doc.id,
  }
}

export function validateWizardDocumentFile(file: File): string | null {
  if (file.size <= 0) return t('الملف فارغ')
  if (file.size > SHIPMENT_DOCUMENT_MAX_BYTES) {
    return t('حجم الملف يتجاوز 20 ميجابايت (حد Backend الحالي)')
  }
  return null
}

export function wizardDocumentsMissingType(slots: WizardDocumentSlot[]): boolean {
  return slots.some((slot) => !slot.document_type_id)
}

export function getPendingWizardUploads(slots: WizardDocumentSlot[]): WizardDocumentSlot[] {
  return slots.filter(
    (slot) =>
      slot.document_type_id > 0 &&
      slot.file &&
      slot.status !== 'uploaded'
  )
}

export function restoreReplacedWizardDocument(slot: WizardDocumentSlot): WizardDocumentSlot {
  const previousId = slot.replacesUploadedId
  if (!previousId) return slot
  return {
    ...slot,
    file: null,
    fileName: slot.originalFileName ?? slot.fileName,
    status: 'uploaded',
    uploadedId: previousId,
    replacesUploadedId: undefined,
    error: null,
  }
}

export async function uploadPendingWizardDocuments(
  shipmentId: number,
  slots: WizardDocumentSlot[],
  onChange: (slots: WizardDocumentSlot[]) => void
): Promise<{ ok: boolean; failed: WizardDocumentSlot[] }> {
  const pending = getPendingWizardUploads(slots)
  let current = slots

  const patch = (localId: string, partial: Partial<WizardDocumentSlot>) => {
    current = current.map((slot) => (slot.localId === localId ? { ...slot, ...partial } : slot))
    onChange(current)
  }

  for (const slot of pending) {
    if (!slot.file) continue
    patch(slot.localId, { status: 'uploading', error: null })
    try {
      const uploaded = await shipmentDocumentService.upload(
        shipmentId,
        {
          document_type_id: slot.document_type_id,
          file: slot.file,
          is_client_visible: slot.is_client_visible,
          original_name: slot.file.name,
        },
        { skipGlobalErrorHandler: true }
      )

      const oldId = slot.replacesUploadedId
      if (oldId) {
        try {
          await shipmentDocumentService.remove(shipmentId, oldId, {
            skipGlobalErrorHandler: true,
          })
        } catch {
          // Replacement is already stored. Leaving the previous document is safer than deleting it first.
        }
      }

      patch(slot.localId, {
        status: 'uploaded',
        uploadedId: uploaded.id,
        fileName: uploaded.original_name ?? slot.file.name,
        originalFileName: uploaded.original_name ?? slot.file.name,
        file: null,
        error: null,
        replacesUploadedId: undefined,
      })
    } catch (error) {
      patch(slot.localId, {
        status: 'failed',
        error: getErrorMessage(error, t('فشل رفع المستند')),
      })
    }
  }

  const failed = current.filter((slot) => slot.status === 'failed')
  return { ok: failed.length === 0, failed }
}
