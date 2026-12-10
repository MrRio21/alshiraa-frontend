import type { BaseEntity } from '@/types/api.type'
import type { PlaceSummary } from '@/features/places/types/place.type'

/** رد السائق: one amount per route, shared by every trip-allowance driver. */
export interface DriverAllowanceRate extends BaseEntity {
  from_place_id: number
  to_place_id: number
  from_place?: PlaceSummary | null
  to_place?: PlaceSummary | null
  /** Decimal string from the API, e.g. "250.00". */
  amount: string
  is_active: boolean
  notes: string | null
}

export interface DriverAllowanceRateInput {
  from_place_id: number
  to_place_id: number
  amount: number
  is_active?: boolean
  notes?: string | null
}

export interface DriverAllowanceRateListParams {
  page?: number
  per_page?: number
  /** Matches the name of either end of the route. */
  search?: string
  status?: 'active' | 'inactive' | 'all'
}
