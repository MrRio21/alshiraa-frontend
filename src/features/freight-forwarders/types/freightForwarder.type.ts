import type { BaseEntity, PaginationParams } from '@/types/api.type'

export interface FreightForwarder extends BaseEntity {
  code: string
  name?: string
  name_ar: string
  name_en: string | null
  email: string | null
  phone: string | null
  is_active: boolean
}

export type FreightForwarderListParams = PaginationParams

export interface CreateFreightForwarderInput {
  code: string
  name_ar: string
  name_en?: string | null
  email?: string | null
  phone?: string | null
  is_active?: boolean
}

export type UpdateFreightForwarderInput = Partial<CreateFreightForwarderInput>
