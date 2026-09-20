import type { BaseEntity, PaginationParams } from '@/types/api.type'

export interface Broker extends BaseEntity {
  name?: string
  name_ar: string
  name_en: string
  phone: string
  percentage: number | string
  address?: string | null
  is_active: boolean
}

export type BrokerListParams = PaginationParams

export interface CreateBrokerInput {
  name_ar: string
  name_en: string
  phone: string
  percentage: number
  address?: string | null
  is_active?: boolean
}

export type UpdateBrokerInput = Partial<CreateBrokerInput>
