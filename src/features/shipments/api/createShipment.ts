import { shipmentService } from './shipmentService'
import type { CreateShipmentInput, Shipment } from '../types/shipment.type'

/** @deprecated Prefer CreateShipmentInput */
export type ShipmentPayload = CreateShipmentInput

export const createShipment = async (data: CreateShipmentInput): Promise<Shipment> => {
  return shipmentService.create(data)
}
