import type { BaseEntity, CreateInput, UpdateInput, PaginationParams } from '@/types/api.type'
import type { TransportCarrierSummary } from './transportCarrier.types'

export type TransportDriverType = 'company' | 'external'

export interface TransportDriver extends BaseEntity {
  carrier_id: number | null
  driver_code: string
  name_ar: string
  name_en: string | null
  phone: string | null
  identity_number: string | null
  license_number: string | null
  license_expiry_date: string | null
  driver_type: TransportDriverType
  is_active: boolean
  carrier?: TransportCarrierSummary | null
}

export type CreateTransportDriverInput = Omit<CreateInput<TransportDriver>, 'carrier'>
export type UpdateTransportDriverInput = UpdateInput<TransportDriver>

export interface TransportDriverListParams extends PaginationParams {
  driver_type?: TransportDriverType | ''
  carrier_id?: number | ''
  license_expiry_from?: string
  license_expiry_to?: string
}
