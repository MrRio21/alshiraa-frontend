import type { BaseEntity, PaginationParams } from '@/types/api.type'

/** Backend `TransportLocationType` integer values. */
export type TransportLocationType = 0 | 1 | 2 | 3 | 4 | 5

export interface TransportLocation extends BaseEntity {
  location_code: string
  name_ar?: string | null
  name_en?: string | null
  name?: string | null
  location_type?: TransportLocationType | number | string | null
  location_type_label?: string | null
  city?: string | null
  address?: string | null
  status?: string | number | null
  is_active?: boolean
}

export interface TransportLocationListParams extends PaginationParams {
  location_type?: number | string
  client_id?: number
  city?: string
  /** Master-data city; matched against the location's free-text city. */
  city_id?: number
}
