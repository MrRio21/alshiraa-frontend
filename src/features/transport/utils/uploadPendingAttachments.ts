import { shipmentDocumentService } from '@/features/shipments/api/clearanceWorkflowServices'
import type { TransportWorkQueueItem } from '../types/transportWorkQueue.type'
import { normalizeContainerNumber } from './transportShipmentForm.helpers'

/** Files picked on the intake form, keyed by document type id. */
export type PendingFilesByType = Record<number, File[]>

/** An extra file with the name the employee typed. */
export interface PendingNamedFile {
  title: string
  file: File
}

export interface PendingAttachments {
  shipment: PendingFilesByType
  shipmentExtras: PendingNamedFile[]
  /** Keyed by container number as typed on the form. */
  containers: { containerNumber: string; files: PendingFilesByType; extras: PendingNamedFile[] }[]
  /** Document type used for the named extra files ("other attachment"). */
  otherTypeId: number | null
}

export interface UploadOutcome {
  uploaded: number
  failed: string[]
}

interface UploadJob {
  file: File
  typeId: number
  title: string | null
  containerId: number | null
  forContainer: boolean
}

/**
 * Uploads the files picked before the shipment existed. Container files are
 * matched to the created containers by number. One failing file does not
 * stop the rest — the failures are returned so the page can report them.
 */
export async function uploadPendingAttachments(
  item: TransportWorkQueueItem,
  pending: PendingAttachments
): Promise<UploadOutcome> {
  const containerIds = new Map(
    (item.cargo.containers ?? []).map((container) => [
      normalizeContainerNumber(container.container_number),
      container.id,
    ])
  )

  const jobs: UploadJob[] = []
  const outcome: UploadOutcome = { uploaded: 0, failed: [] }

  const addExtras = (extras: PendingNamedFile[], containerId: number | null, forContainer: boolean) => {
    for (const extra of extras) {
      if (pending.otherTypeId === null) {
        outcome.failed.push(extra.file.name)
        continue
      }
      jobs.push({ file: extra.file, typeId: pending.otherTypeId, title: extra.title, containerId, forContainer })
    }
  }

  for (const [typeId, files] of Object.entries(pending.shipment)) {
    for (const file of files) {
      jobs.push({ file, typeId: Number(typeId), title: null, containerId: null, forContainer: false })
    }
  }
  addExtras(pending.shipmentExtras, null, false)

  for (const { containerNumber, files: byType, extras } of pending.containers) {
    const containerId = containerIds.get(normalizeContainerNumber(containerNumber)) ?? null
    for (const [typeId, files] of Object.entries(byType)) {
      for (const file of files) {
        jobs.push({ file, typeId: Number(typeId), title: null, containerId, forContainer: true })
      }
    }
    addExtras(extras, containerId, true)
  }

  for (const job of jobs) {
    // A container file whose container was not created cannot be attached.
    if (job.forContainer && job.containerId === null) {
      outcome.failed.push(job.file.name)
      continue
    }
    try {
      await shipmentDocumentService.upload(
        item.shipment_id,
        {
          document_type_id: job.typeId,
          file: job.file,
          shipment_container_id: job.containerId,
          title: job.title,
        },
        { skipGlobalErrorHandler: true }
      )
      outcome.uploaded += 1
    } catch {
      outcome.failed.push(job.file.name)
    }
  }

  return outcome
}

export function hasPendingFiles(pending: PendingAttachments): boolean {
  const count = (byType: PendingFilesByType) => Object.values(byType).reduce((sum, files) => sum + files.length, 0)
  return (
    count(pending.shipment) > 0 ||
    pending.shipmentExtras.length > 0 ||
    pending.containers.some((container) => count(container.files) > 0 || container.extras.length > 0)
  )
}
