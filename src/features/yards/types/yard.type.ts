import type { PaginationParams } from '@/types/api.type'
import type { City } from '@/features/cities/types/city.type'

export interface Yard {
  id: number
  code: string
  name_ar: string
  name_en: string | null
  /** Localized display name from YardResource. */
  name?: string
  city_id: number | null
  city?: City | null
  is_active: boolean
  notes: string | null
  created_at: string
  updated_at: string
}

export interface CreateYardInput {
  code: string
  name_ar: string
  name_en?: string | null
  city_id?: number | null
  is_active?: boolean
  notes?: string | null
}

export type UpdateYardInput = Partial<CreateYardInput>

export type YardListParams = PaginationParams
