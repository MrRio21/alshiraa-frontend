import type { BaseEntity, PaginationParams } from '@/types/api.type'

/** ExtraServiceTypeResource — endpoint `/shipment-extra-service-types` */
export interface ExtraServiceType extends BaseEntity {
  code: string
  name_ar: string
  name_en: string | null
  is_active: boolean
}

export type ExtraServiceTypeListParams = PaginationParams

export interface CreateExtraServiceTypeInput {
  code: string
  name_ar: string
  name_en?: string | null
  is_active?: boolean
}

export type UpdateExtraServiceTypeInput = Partial<CreateExtraServiceTypeInput>
