import { axiosInstance } from '@/lib/axios'
import { extractApiEntity } from '@/lib/extractApiEntity'
import type { Shipment } from '../types/shipment.type'
import type { ShipmentFormData } from '../schemas/shipment.schema'

export type ShipmentPayload = Omit<ShipmentFormData, 'containers' | 'sub_client_id'> & {
  /** Workflow status — API field name */
  status?: number
  /** Omitted on update = no change; null = detach; number = assign */
  sub_client_id?: number | null
}

export const createShipment = async (data: ShipmentPayload): Promise<Shipment> => {
  const response = await axiosInstance.post<Shipment>('/shipments', data)
  return extractApiEntity<Shipment>(response.data)
}
