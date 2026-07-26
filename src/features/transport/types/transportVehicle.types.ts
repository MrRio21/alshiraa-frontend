import type { BaseEntity, CreateInput, PaginationParams } from '@/types/api.type'
import type { TransportCarrierSummary } from './transportCarrier.types'

export enum TransportVehicleCategory {
  Truck = 0,
  Trailer = 1,
  Pickup = 2,
  Other = 3,
}

export enum TransportVehicleOwnershipType {
  Company = 0,
  ExternalCarrier = 1,
  Rented = 2,
}

export enum TransportVehicleStatus {
  Inactive = 0,
  Available = 1,
  OnTrip = 2,
  Maintenance = 3,
  Suspended = 4,
}

export interface TransportVehicleSummary {
  id: number
  vehicle_code: string
  plate_number: string | null
  plate_letters_en: string | null
  plate_letters_ar: string | null
  plate_display?: string | null
  vehicle_category: TransportVehicleCategory
}

export interface TransportVehicle extends BaseEntity {
  carrier_id: number | null
  parent_vehicle_id: number | null
  vehicle_code: string
  vehicle_category: TransportVehicleCategory
  ownership_type: TransportVehicleOwnershipType
  plate_number: string | null
  plate_letters_ar: string | null
  plate_letters_en: string | null
  plate_key?: string | null
  plate_display?: string | null
  make: string | null
  model: string | null
  model_year: number | null
  color: string | null
  registration_expiry_date: string | null
  insurance_expiry_date: string | null
  operating_card_expiry_date: string | null
  inspection_expiry_date: string | null
  status: TransportVehicleStatus
  status_label?: string
  is_available?: boolean
  carrier?: TransportCarrierSummary | null
  parent_vehicle?: TransportVehicleSummary | null
}

export type CreateTransportVehicleInput = Omit<
  CreateInput<TransportVehicle>,
  'plate_key' | 'plate_display' | 'carrier' | 'parent_vehicle' | 'status'
> & { status?: TransportVehicleStatus }
export type UpdateTransportVehicleInput = Partial<CreateTransportVehicleInput>

export interface TransportVehicleListParams extends Omit<PaginationParams, 'status'> {
  vehicle_category?: TransportVehicleCategory | ''
  ownership_type?: TransportVehicleOwnershipType | ''
  status?: number | string
  carrier_id?: number | ''
  registration_expiry_from?: string
  registration_expiry_to?: string
  insurance_expiry_from?: string
  insurance_expiry_to?: string
  operating_card_expiry_from?: string
  operating_card_expiry_to?: string
  inspection_expiry_from?: string
  inspection_expiry_to?: string
  available?: 1 | ''
}
