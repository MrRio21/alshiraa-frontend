import { axiosInstance } from '@/lib/axios'
import type { Shipment } from '../types/shipment.type'
import type { ShipmentPayload } from './createShipment'

export const updateShipment = async (id: number, data: ShipmentPayload): Promise<Shipment> => {
  const response = await axiosInstance.put<Shipment>(`/shipments/${id}`, data)
  return response.data
}
