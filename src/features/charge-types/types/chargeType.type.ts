import type { BaseEntity, PaginationParams } from '@/types/api.type'

/** ShipmentChargeTypeResource — endpoint `/shipment-charge-types` */
export interface ChargeType extends BaseEntity {
  code: string
  name_ar: string
  name_en: string | null
  is_active: boolean
}

export type ChargeTypeListParams = PaginationParams

export interface CreateChargeTypeInput {
  code: string
  name_ar: string
  name_en?: string | null
  is_active?: boolean
}

export type UpdateChargeTypeInput = Partial<CreateChargeTypeInput>
