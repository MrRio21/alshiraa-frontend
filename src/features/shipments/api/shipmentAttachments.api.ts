import { axiosInstance } from '@/lib/axios'
import { API_ROUTES } from '@/lib/apiConfig'
import type {
  ShipmentAttachment,
  CreateShipmentAttachmentInput,
  UpdateShipmentAttachmentInput,
} from '../types/shipment.type'

export const shipmentAttachmentsApi = {
  getAll: async (shipmentId: number): Promise<ShipmentAttachment[]> => {
    const res = await axiosInstance.get<ShipmentAttachment[]>(
      API_ROUTES.shipments.shipmentAttachments(shipmentId)
    )
    return res.data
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
