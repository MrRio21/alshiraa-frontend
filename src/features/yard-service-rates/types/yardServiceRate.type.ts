import type { PaginationParams } from '@/types/api.type'

export type YardBillingUnit = 'fixed' | 'day' | 'unit' | 'ton' | 'hour'

export const BILLING_UNIT_LABELS: Record<YardBillingUnit, string> = {
  fixed: 'مقطوع',
  day: 'يوم',
  unit: 'وحدة',
  ton: 'طن',
  hour: 'ساعة',
}

export interface YardServiceRate {
  id: number
  yard_id: number
  service_code: string
  service_name_ar: string
  service_name_en: string | null
  /** Localized display name from YardServiceRateResource. */
  name?: string
  billing_unit: YardBillingUnit
  rate: number
  currency_code: string
  is_active: boolean
  created_at: string
  updated_at: string
  yard?: { id: number; code?: string; name_ar: string; name?: string } | null
}

export interface YardServiceRateListParams extends PaginationParams {
  yard_id?: number
}

export interface CreateYardServiceRateInput {
  yard_id: number
  service_code: string
  service_name_ar: string
  service_name_en?: string | null
  billing_unit: YardBillingUnit
  rate: number
  currency_code?: string
  is_active?: boolean
}

export type UpdateYardServiceRateInput = Partial<CreateYardServiceRateInput>

/** Well-known service codes used across Inbound/Outbound default pricing. */
export const SERVICE_CODE = {
  DAILY_STORAGE: 'daily_storage',
  HANDLING: 'handling',
  WRAPPING: 'wrapping',
} as const
