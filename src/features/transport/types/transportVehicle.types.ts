import type { BaseEntity, CreateInput, PaginationParams } from '@/types/api.type'
import type { TransportCarrierSummary } from './transportCarrier.types'

export type TransportVehicleOwnershipType = 'company' | 'external'

export interface TransportVehicleSummary {
  id: number
  vehicle_code: string
  plate_number: string | null
  plate_type?: string | null
  vehicle_type?: string | null
}

export interface TransportVehicle extends BaseEntity {
  carrier_id: number | null
  vehicle_code: string
  plate_number: string | null
  plate_type: string | null
  vehicle_type: string | null
  ownership_type: TransportVehicleOwnershipType
  make: string | null
  model: string | null
  model_year: number | null
  capacity_weight_kg: number | string | null
  is_active: boolean
  carrier?: TransportCarrierSummary | null
}

export type CreateTransportVehicleInput = Omit<CreateInput<TransportVehicle>, 'carrier'>
export type UpdateTransportVehicleInput = Partial<CreateTransportVehicleInput>

export interface TransportVehicleListParams extends PaginationParams {
  ownership_type?: TransportVehicleOwnershipType | ''
  carrier_id?: number | ''
  vehicle_type?: string
  plate_type?: string
}
