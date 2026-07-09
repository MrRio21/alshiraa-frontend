import { axiosInstance } from '@/lib/axios'
import type { Shipment } from '../types/shipment.type'
import type { ShipmentFormData } from '../schemas/shipment.schema'

export type ShipmentPayload = Omit<ShipmentFormData, 'containers'>

export const createShipment = async (data: ShipmentPayload): Promise<Shipment> => {
  const response = await axiosInstance.post<Shipment>('/shipments', data)
  return response.data
}
