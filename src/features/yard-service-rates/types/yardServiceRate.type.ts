import type { PaginationParams } from '@/types/api.type'
import { t } from '@/i18n/t'


export type YardBillingUnit = 'fixed' | 'day' | 'unit' | 'ton' | 'hour'

export const BILLING_UNITS: YardBillingUnit[] = ['fixed', 'day', 'unit', 'ton', 'hour']

export const BILLING_UNIT_LABELS: Record<YardBillingUnit, string> = {
  fixed: 'مبلغ ثابت',
  day: 'يومي',
  unit: 'لكل وحدة',
  ton: 'لكل طن',
  hour: 'لكل ساعة',
}

export interface YardServiceRate {
  id: number
  yard_id: number
  service_code: string
  service_key: string | null
  service_name_ar: string
  service_name_en: string | null
  name_ar?: string | null
  name_en?: string | null
  /** Localized display name from YardServiceRateResource. */
  name?: string
  billing_unit: YardBillingUnit
  pricing_basis: number | null
  rate: number
  amount: number | null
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

export function getServiceRateName(rate: YardServiceRate): string {
  return rate.name || rate.service_name_ar || rate.name_ar || rate.service_code
}

export function getBillingUnitLabel(unit: string | null | undefined): string {
  if (!unit) return '—'
  return t(BILLING_UNIT_LABELS[unit as YardBillingUnit]) ?? unit
}
