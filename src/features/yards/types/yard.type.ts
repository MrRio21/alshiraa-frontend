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
  location: string | null
  capacity: number | null
  /** Raw integer status from YardResource — prefer `is_active` in UI. */
  status?: number | null
  is_active: boolean
  notes: string | null
  created_at: string
  updated_at: string
}

/** An active yard to choose, from `/yards/options`. */
export interface YardOption {
  id: number
  name: string
  code: string
  city_id: number | null
}

export interface CreateYardInput {
  code: string
  name_ar: string
  name_en?: string | null
  city_id: number
  location?: string | null
  capacity?: number | null
  is_active?: boolean
  notes?: string | null
}

export type UpdateYardInput = Partial<CreateYardInput>

export type YardListParams = PaginationParams

export function getYardDisplayName(yard: Pick<Yard, 'name' | 'name_ar' | 'code'>): string {
  return yard.name || yard.name_ar || yard.code
}
