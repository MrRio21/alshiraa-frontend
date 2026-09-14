import type { BaseEntity } from '@/types/api.type'

/**
 * Backend `ClientAttachmentResource` fields only.
 *
 * `uploaded_by` is the user id. `uploaded_by_name` is present only when
 * the `uploadedBy` relation is loaded (show / nested client payload).
 */
export interface ClientAttachment extends BaseEntity {
  client_id: number
  title: string
  original_name: string
  mime_type: string | null
  file_size: number | null
  uploaded_by: number | null
  uploaded_by_name?: string | null
}

export interface UploadClientAttachmentInput {
  title: string
  file: File
}

export interface NormalizedClientAttachment {
  id: number
  clientId: number
  title: string
  originalFilename: string
  uploadedBy: string
  createdAt: string | null
}
