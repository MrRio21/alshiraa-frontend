import type { BaseEntity, CreateInput, UpdateInput, PaginationParams } from '@/types/api.type'

export interface TransportCitySummary {
  id: number
  name_ar?: string | null
  name_en?: string | null
  code?: string | null
}

export interface TransportCarrierSummary {
  id: number
  carrier_code: string
  name_ar: string
  name_en: string | null
}

export interface TransportCarrier extends BaseEntity {
  carrier_code: string
  name_ar: string
  name_en: string | null
  contact_person_name: string | null
  phone: string | null
  email: string | null
  cr_number: string | null
  vat_number: string | null
  city_id: number | null
  city?: TransportCitySummary | null
  is_active: boolean
  drivers_count?: number
  vehicles_count?: number
}

export type CreateTransportCarrierInput = Omit<
  CreateInput<TransportCarrier>,
  'city' | 'drivers_count' | 'vehicles_count'
>
export type UpdateTransportCarrierInput = UpdateInput<TransportCarrier>

export interface TransportCarrierListParams extends PaginationParams {
  city_id?: number
}
