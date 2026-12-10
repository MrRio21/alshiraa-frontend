import type { BaseEntity } from '@/types/api.type'

/** رد السائق for one shipment service, shared by every trip-allowance driver. */
export interface DriverServiceAllowance extends BaseEntity {
  service_id: number
  service?: { id: number; code: string | null; name_ar: string; name_en: string | null } | null
  /** Decimal string from the API, e.g. "75.00". */
  amount: string
  is_active: boolean
  notes: string | null
}

export interface DriverServiceAllowanceInput {
  service_id: number
  amount: number
  is_active?: boolean
  notes?: string | null
}

export interface DriverServiceAllowanceListParams {
  page?: number
  per_page?: number
  /** Matches the service name or code. */
  search?: string
  status?: 'active' | 'inactive' | 'all'
}
