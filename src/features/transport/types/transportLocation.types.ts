import type { BaseEntity, CreateInput, PaginationParams } from '@/types/api.type'
import { EntityStatus } from '@/features/master-data/types'

export { EntityStatus as TransportLocationStatus }

export enum TransportLocationType {
  Port = 0,
  Terminal = 1,
  Warehouse = 2,
  Client = 3,
  Yard = 4,
  Other = 5,
}

export interface TransportLocationClientSummary {
  id: number
  name?: string
  name_ar?: string
  client_code?: string | null
}

export interface TransportLocation extends BaseEntity {
  client_id: number | null
  location_code: string
  name_ar: string
  name_en: string | null
  location_type: TransportLocationType
  city: string
  district: string | null
  latitude: number | null
  longitude: number | null
  contact_name: string | null
  contact_phone: string | null
  requires_appointment: boolean
  status: EntityStatus
  status_label?: string
  client?: TransportLocationClientSummary | null
}

export type CreateTransportLocationInput = Omit<
  CreateInput<TransportLocation>,
  'client' | 'status'
> & { status?: EntityStatus }
export type UpdateTransportLocationInput = Partial<CreateTransportLocationInput>

export interface TransportLocationListParams extends PaginationParams {
  location_type?: TransportLocationType | ''
  client_id?: number | ''
  city?: string
  requires_appointment?: 1 | ''
  /** active | inactive | all */
  status?: string
}
