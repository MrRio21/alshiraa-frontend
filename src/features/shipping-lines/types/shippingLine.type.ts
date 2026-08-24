import type { BaseEntity, PaginationParams } from '@/types/api.type'

export interface ShippingLine extends BaseEntity {
  code: string
  name?: string
  name_ar: string
  name_en: string | null
  phone: string | null
  email: string | null
  is_active: boolean
}

export type ShippingLineListParams = PaginationParams

export interface CreateShippingLineInput {
  code: string
  name_ar: string
  name_en?: string | null
  phone?: string | null
  email?: string | null
  is_active?: boolean
}

export type UpdateShippingLineInput = Partial<CreateShippingLineInput>
