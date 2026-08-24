import type { BaseEntity, PaginationParams } from '@/types/api.type'

/** ShipmentUpdateStatusResource */
export interface ShipmentUpdateStatus extends BaseEntity {
  name_ar: string
  name_en: string | null
  color: string | null
  is_active: boolean
  created_by: number | null
}

export type ShipmentUpdateStatusListParams = PaginationParams

export interface CreateShipmentUpdateStatusInput {
  name_ar: string
  name_en?: string | null
  color?: string | null
  is_active?: boolean
}

export type UpdateShipmentUpdateStatusInput = Partial<CreateShipmentUpdateStatusInput>
