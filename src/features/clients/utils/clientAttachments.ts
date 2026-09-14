import axios from 'axios'
import type { AuthUser } from '@/features/auth/types/auth.type'
import {
  downloadAuthorizedFile,
  openBlobInNewTab,
} from '@/features/finance/utils/authorizedDownload'
import { isClientAuthUser } from '@/features/shipments/utils/shipmentInvoiceAccess'
import { API_ROUTES } from '@/lib/apiConfig'
import type {
  ClientAttachment,
  NormalizedClientAttachment,
} from '../types/clientAttachment.type'

/** Spatie names from ClientAttachmentController / ShipmentClientAttachmentController. */
export const CLIENT_ATTACHMENT_PERMISSIONS = {
  index: 'client-attachments.index',
  store: 'client-attachments.store',
  show: 'client-attachments.show',
  destroy: 'client-attachments.destroy',
} as const

/** Backend StoreClientAttachmentRequest: file max 20480 KB = 20 MB */
export const CLIENT_ATTACHMENT_MAX_BYTES = 20 * 1024 * 1024

export function canViewClientAttachments(
  user: AuthUser | null | undefined,
  hasAnyPermission?: (permissions: string[]) => boolean
): boolean {
  if (isClientAuthUser(user)) return false
  if (!user) return false
  if (!hasAnyPermission) return true
  return hasAnyPermission([
    CLIENT_ATTACHMENT_PERMISSIONS.index,
    CLIENT_ATTACHMENT_PERMISSIONS.show,
  ])
}

export function canStoreClientAttachments(
  user: AuthUser | null | undefined,
  hasAnyPermission: (permissions: string[]) => boolean
): boolean {
  if (isClientAuthUser(user)) return false
  return hasAnyPermission([CLIENT_ATTACHMENT_PERMISSIONS.store])
}

export function canDestroyClientAttachments(
  user: AuthUser | null | undefined,
  hasAnyPermission: (permissions: string[]) => boolean
): boolean {
  if (isClientAuthUser(user)) return false
  return hasAnyPermission([CLIENT_ATTACHMENT_PERMISSIONS.destroy])
}

export function canAccessShipmentClientAttachments(
  user: AuthUser | null | undefined
): boolean {
  return Boolean(user) && !isClientAuthUser(user)
}

export function normalizeClientAttachment(
  attachment: ClientAttachment
): NormalizedClientAttachment {
  const originalFilename = attachment.original_name?.trim() || '—'

  return {
    id: attachment.id,
    clientId: attachment.client_id,
    title: attachment.title?.trim() || originalFilename,
    originalFilename,
    uploadedBy: attachment.uploaded_by_name?.trim() || '—',
    createdAt: attachment.created_at ?? null,
  }
}

export function clientAttachmentsPath(clientId: number): string {
  return API_ROUTES.clientAttachments(clientId)
}

export function clientAttachmentPath(clientId: number, attachmentId: number): string {
  return API_ROUTES.clientAttachment(clientId, attachmentId)
}

export function clientAttachmentFilePath(clientId: number, attachmentId: number): string {
  return API_ROUTES.clientAttachmentFile(clientId, attachmentId)
}

export function shipmentClientAttachmentsPath(shipmentId: number): string {
  return API_ROUTES.shipmentClientAttachments(shipmentId)
}

export function shipmentClientAttachmentPath(
  shipmentId: number,
  attachmentId: number
): string {
  return API_ROUTES.shipmentClientAttachment(shipmentId, attachmentId)
}

export function shipmentClientAttachmentFilePath(
  shipmentId: number,
  attachmentId: number
): string {
  return API_ROUTES.shipmentClientAttachmentFile(shipmentId, attachmentId)
}

export function isHttpErrorStatus(error: unknown, status: number): boolean {
  return axios.isAxiosError(error) && error.response?.status === status
}

export async function openClientAttachmentFile(options: {
  clientId: number
  attachmentId: number
  shipmentId?: number
  filename?: string | null
  mode?: 'view' | 'download'
}): Promise<void> {
  const path =
    options.shipmentId && options.shipmentId > 0
      ? shipmentClientAttachmentFilePath(options.shipmentId, options.attachmentId)
      : clientAttachmentFilePath(options.clientId, options.attachmentId)

  const blob = await downloadAuthorizedFile(path)
  if (options.mode === 'download') {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = options.filename?.trim() || 'attachment'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
    return
  }
  openBlobInNewTab(blob)
}

export function toDateInputValue(value: string | null | undefined): string {
  if (!value) return ''
  return value.slice(0, 10)
}
