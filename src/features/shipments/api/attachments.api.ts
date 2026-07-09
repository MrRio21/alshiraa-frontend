import { axiosInstance } from '@/lib/axios'
import { API_ROUTES } from '@/lib/apiConfig'
import type { Attachment, CreateFileAttachmentInput } from '../types/shipment.type'

export const attachmentsApi = {
  /** GET /attachments?model_type=Shipment&model_id=:id */
  getAll: async (shipmentId: number): Promise<Attachment[]> => {
    const res = await axiosInstance.get<Attachment[]>(API_ROUTES.attachments, {
      params: { model_type: 'Shipment', model_id: shipmentId },
    })
    return res.data
  },

  /** POST /attachments — multipart/form-data (model_type, model_id, file) */
  upload: async (input: CreateFileAttachmentInput): Promise<Attachment> => {
    const form = new FormData()
    form.append('model_type', input.model_type)
    form.append('model_id', String(input.model_id))
    form.append('file', input.file)

    const res = await axiosInstance.post<Attachment>(API_ROUTES.attachments, form)
    return res.data
  },

  remove: async (id: number): Promise<void> => {
    await axiosInstance.delete(`${API_ROUTES.attachments}/${id}`)
  },
}
