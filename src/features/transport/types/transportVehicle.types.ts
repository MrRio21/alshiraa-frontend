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

export interface TransportVehicleDefaultDriver {
  id: number
  driver_code?: string | null
  name?: string | null
  name_ar?: string | null
  phone?: string | null
  is_active?: boolean
}

export interface TransportVehicle extends BaseEntity {
  carrier_id: number | null
  default_driver_id?: number | null
  default_driver?: TransportVehicleDefaultDriver | null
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

export type CreateTransportVehicleInput = Omit<
  CreateInput<TransportVehicle>,
  'carrier' | 'default_driver'
>
export type UpdateTransportVehicleInput = Partial<CreateTransportVehicleInput>

export interface TransportVehicleListParams extends PaginationParams {
  ownership_type?: TransportVehicleOwnershipType | ''
  carrier_id?: number | ''
  vehicle_type?: string
  plate_type?: string
}
