import type { BaseEntity, PaginationParams } from '@/types/api.type'
import type { Country } from '@/features/countries/types/country.type'
import type { City } from '@/features/cities/types/city.type'

/** Backend PortType enum values. */
export type PortType = 'sea' | 'air' | 'land'

export interface Port extends BaseEntity {
  code: string
  /** Locale-resolved display name from HasLocalizedNames */
  name?: string
  name_ar: string
  name_en: string | null
  port_type: PortType | null
  country_id: number | null
  city_id: number | null
  country?: Country | null
  city?: City | null
  is_active: boolean
}

export interface PortListParams extends PaginationParams {
  port_type?: PortType
  country_id?: number
}

export interface CreatePortInput {
  code: string
  name_ar: string
  name_en?: string | null
  port_type: PortType
  country_id: number
  city_id?: number | null
  is_active?: boolean
}

export type UpdatePortInput = Partial<CreatePortInput>
