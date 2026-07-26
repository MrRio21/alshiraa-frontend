import type { BaseEntity, CreateInput, UpdateInput } from '@/types/api.type'
import type { PaginationParams } from '@/types/api.type'
import { EntityStatus } from '@/features/master-data/types'

export { EntityStatus as TransportCarrierStatus }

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
  country: string | null
  city: string | null
  address: string | null
  status: EntityStatus
  status_label?: string
  drivers_count?: number
  vehicles_count?: number
}

export type CreateTransportCarrierInput = Omit<CreateInput<TransportCarrier>, 'status'> & {
  status?: EntityStatus
}
export type UpdateTransportCarrierInput = UpdateInput<TransportCarrier>

export interface TransportCarrierListParams extends PaginationParams {
  city?: string
  /** active | inactive | all */
  status?: string
}
