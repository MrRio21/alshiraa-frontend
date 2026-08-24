import { shipmentService } from './shipmentService'
import type { Shipment, UpdateShipmentInput } from '../types/shipment.type'

export const updateShipment = async (
  id: number,
  data: UpdateShipmentInput
): Promise<Shipment> => {
  return shipmentService.update(id, data)
}
