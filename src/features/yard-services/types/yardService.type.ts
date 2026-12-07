import type { PaginationParams } from '@/types/api.type'
import type { YardBillingUnit } from '@/features/yard-service-rates/types/yardServiceRate.type'

/** A service in the yard service catalog (`/yard-services`). Prices per yard live in yard-service-rates. */
export interface YardServiceItem {
  id: number
  code: string
  name_ar: string
  name_en: string | null
  /** Localized display name. */
  name: string
  billing_unit: YardBillingUnit
  description: string | null
  /** Core services (daily_storage, handling): only the name can change. */
  is_system: boolean
  is_active: boolean
  /** Number of yards that price this service. */
  rates_count?: number
  created_at: string
  updated_at: string
}

export type YardServiceListParams = PaginationParams

export interface CreateYardServiceInput {
  code: string
  name_ar: string
  name_en?: string | null
  billing_unit: YardBillingUnit
  description?: string | null
  is_active?: boolean
}

export type UpdateYardServiceInput = Partial<CreateYardServiceInput>
