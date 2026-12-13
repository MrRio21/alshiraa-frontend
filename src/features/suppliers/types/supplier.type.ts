import type { BaseEntity, PaginationParams } from '@/types/api.type'
import type { Country } from '@/features/countries/types/country.type'

export interface Supplier extends BaseEntity {
  code: string
  name?: string
  name_ar: string
  name_en: string | null
  phone: string | null
  email: string | null
  country_id: number | null
  country?: Country | null
  is_active: boolean
  credit_days?: number
}

export type SupplierListParams = PaginationParams

export interface CreateSupplierInput {
  code: string
  name_ar: string
  name_en?: string | null
  phone?: string | null
  email?: string | null
  country_id?: number | null
  is_active?: boolean
  credit_days?: number
}

export type UpdateSupplierInput = Partial<CreateSupplierInput>
