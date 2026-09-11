import { shipmentService } from './shipmentService'
import type { PaginatedResponse } from '@/types/api.type'
import type { Shipment, ShipmentListParams } from '../types/shipment.type'

export type GetShipmentsResponse = PaginatedResponse<Shipment>

export const getShipments = async (
  params?: ShipmentListParams,
  options?: { skipGlobalErrorHandler?: boolean }
): Promise<GetShipmentsResponse> => {
  return shipmentService.getAll(params, options)
}

export const getShipment = async (id: number): Promise<Shipment> => {
  return shipmentService.getById(id)
}
