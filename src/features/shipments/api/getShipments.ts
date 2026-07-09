import { createCrudService } from '@/lib/genericCrudService'
import type { PaginatedResponse } from '@/types/api.type'
import type { Shipment, ShipmentFilterParams } from '../types/shipment.type'

export type GetShipmentsResponse = PaginatedResponse<Shipment>

const shipmentService = createCrudService<Shipment>('/shipments')

export const getShipments = async (
  params?: ShipmentFilterParams
): Promise<GetShipmentsResponse> => {
  return shipmentService.getAll(params)
}

export const getShipment = async (id: number): Promise<Shipment> => {
  return shipmentService.getById(id)
}
