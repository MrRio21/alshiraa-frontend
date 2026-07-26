import type { BaseEntity, CreateInput, UpdateInput, PaginationParams } from '@/types/api.type'
import type { TransportCarrierSummary } from './transportCarrier.types'

export enum TransportDriverType {
  Company = 0,
  ExternalCarrier = 1,
}

export enum TransportDriverStatus {
  Inactive = 0,
  Available = 1,
  OnTrip = 2,
  Suspended = 3,
  Leave = 4,
}

export interface TransportDriver extends BaseEntity {
  carrier_id: number | null
  driver_code: string
  name_ar: string
  name_en: string | null
  phone: string | null
  identity_number: string | null
  identity_expiry_date: string | null
  nationality: string | null
  license_number: string | null
  license_expiry_date: string
  driver_type: TransportDriverType
  status: TransportDriverStatus
  status_label?: string
  is_available?: boolean
  carrier?: TransportCarrierSummary | null
}

export type CreateTransportDriverInput = Omit<CreateInput<TransportDriver>, 'status'> & {
  status?: TransportDriverStatus
}
export type UpdateTransportDriverInput = UpdateInput<TransportDriver>

export interface TransportDriverListParams extends Omit<PaginationParams, 'status'> {
  driver_type?: TransportDriverType | ''
  /** Integer enum value for driver operational status */
  status?: number | string
  carrier_id?: number | ''
  license_expiry_from?: string
  license_expiry_to?: string
  identity_expiry_from?: string
  identity_expiry_to?: string
  /** 1 = only status=Available drivers */
  available?: 1 | ''
}
