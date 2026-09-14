import { axiosInstance } from '@/lib/axios'
import { normalizeListResponse } from '@/lib/normalizePagination'
import type {
  ClientAttachment,
  UploadClientAttachmentInput,
} from '../types/clientAttachment.type'
import {
  clientAttachmentPath,
  clientAttachmentsPath,
  shipmentClientAttachmentsPath,
} from '../utils/clientAttachments'

export const clientAttachmentService = {
  getAll: async (
    clientId: number,
    options?: { skipGlobalErrorHandler?: boolean; shipmentId?: number }
  ): Promise<ClientAttachment[]> => {
    const path =
      options?.shipmentId && options.shipmentId > 0
        ? shipmentClientAttachmentsPath(options.shipmentId)
        : clientAttachmentsPath(clientId)

    const res = await axiosInstance.get(path, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return normalizeListResponse<ClientAttachment>(res.data)
  },

  upload: async (
    clientId: number,
    data: UploadClientAttachmentInput
  ): Promise<ClientAttachment> => {
    const form = new FormData()
    form.append('title', data.title.trim())
    form.append('file', data.file)
    const res = await axiosInstance.post<ClientAttachment>(clientAttachmentsPath(clientId), form, {
      timeout: 120_000,
    })
    return res.data
  },

  remove: async (clientId: number, attachmentId: number): Promise<void> => {
    await axiosInstance.delete(clientAttachmentPath(clientId, attachmentId))
  },
}
