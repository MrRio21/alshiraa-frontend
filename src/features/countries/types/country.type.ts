import type { BaseEntity, PaginationParams } from '@/types/api.type'

export interface Country extends BaseEntity {
  iso2: string
  iso3: string | null
  name: string
  name_ar: string
  name_en: string | null
  phone_code: string | null
  is_active: boolean
}

export interface CountryListParams extends PaginationParams {}

export interface CreateCountryInput {
  iso2: string
  iso3?: string | null
  name_ar: string
  name_en?: string | null
  phone_code?: string | null
  is_active?: boolean
}

export type UpdateCountryInput = Partial<CreateCountryInput>
