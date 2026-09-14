import {
  downloadAuthorizedFile,
  openBlobInNewTab,
} from '@/features/finance/utils/authorizedDownload'

export function shipmentDocumentFilePath(shipmentId: number, documentId: number): string {
  return `/shipments/${shipmentId}/documents/${documentId}/file`
}

export async function downloadShipmentDocumentBlob(
  shipmentId: number,
  documentId: number
): Promise<Blob> {
  return downloadAuthorizedFile(shipmentDocumentFilePath(shipmentId, documentId))
}

export async function openShipmentDocumentFile(options: {
  shipmentId: number
  documentId: number
  filename?: string | null
  mode?: 'view' | 'download'
}): Promise<void> {
  const blob = await downloadShipmentDocumentBlob(options.shipmentId, options.documentId)
  if (options.mode === 'download') {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = options.filename?.trim() || 'document'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
    return
  }
  openBlobInNewTab(blob)
}
