import type { BaseEntity, PaginationParams } from '@/types/api.type'
import type { Country } from '@/features/countries/types/country.type'

export interface City extends BaseEntity {
  country_id: number
  country?: Country | null
  code: string | null
  name: string
  name_ar: string
  name_en: string | null
  is_active: boolean
}

export interface CityListParams extends PaginationParams {
  country_id?: number
}

export interface CreateCityInput {
  country_id: number
  code?: string | null
  name_ar: string
  name_en?: string | null
  is_active?: boolean
}

export type UpdateCityInput = Partial<CreateCityInput>
