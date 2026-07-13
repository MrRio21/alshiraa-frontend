import { axiosInstance } from '@/lib/axios'
import { API_ROUTES } from '@/lib/apiConfig'
import { normalizeListResponse } from '@/lib/normalizePagination'
import { attachmentsApi } from './attachments.api'
import { mergeShipmentAttachmentsWithFiles } from '../utils/shipmentAttachmentUtils'
import type {
  ShipmentAttachment,
  CreateShipmentAttachmentInput,
  UpdateShipmentAttachmentInput,
} from '../types/shipment.type'

export const shipmentAttachmentsApi = {
  listRecords: async (shipmentId: number): Promise<ShipmentAttachment[]> => {
    const res = await axiosInstance.get(API_ROUTES.shipments.shipmentAttachments(shipmentId))
    return normalizeListResponse<ShipmentAttachment>(res.data)
  },

  getAll: async (shipmentId: number): Promise<ShipmentAttachment[]> => {
    const records = await shipmentAttachmentsApi.listRecords(shipmentId)

    let files: Awaited<ReturnType<typeof attachmentsApi.getAll>> = []
    try {
      files = await attachmentsApi.getAll(shipmentId)
    } catch {
      // Records can still be shown even if file index fails.
    }

    return mergeShipmentAttachmentsWithFiles(records, files, shipmentId)
  },

  create: async (
    shipmentId: number,
    data: CreateShipmentAttachmentInput
  ): Promise<ShipmentAttachment> => {
    const res = await axiosInstance.post<ShipmentAttachment>(
      API_ROUTES.shipments.shipmentAttachments(shipmentId),
      data
    )
    return res.data
  },

  update: async (
    shipmentId: number,
    id: number,
    data: UpdateShipmentAttachmentInput
  ): Promise<ShipmentAttachment> => {
    const res = await axiosInstance.put<ShipmentAttachment>(
      API_ROUTES.shipments.shipmentAttachment(shipmentId, id),
      data
    )
    return res.data
  },

  remove: async (shipmentId: number, id: number): Promise<void> => {
    await axiosInstance.delete(API_ROUTES.shipments.shipmentAttachment(shipmentId, id))
  },
}
