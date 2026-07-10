export type YardPricingBasis = 0 | 1 | 2

export const PRICING_BASIS_LABELS: Record<YardPricingBasis, string> = {
  0: 'يومي',
  1: 'ساعي',
  2: 'مقطوع',
}

export interface YardServiceRate {
  id: number
  service_key: string
  name_ar: string
  name_en: string | null
  amount: number
  pricing_basis: YardPricingBasis | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type CreateYardServiceRateInput = Omit<YardServiceRate, 'id' | 'created_at' | 'updated_at'>
export type UpdateYardServiceRateInput = Partial<CreateYardServiceRateInput>

/** Well-known service keys used across Inbound/Outbound default pricing. */
export const SERVICE_KEY = {
  DAILY_STORAGE: 'daily_storage',
  HANDLING: 'handling',
  WRAPPING: 'wrapping',
} as const
