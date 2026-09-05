import type { BaseEntity, PaginationParams } from '@/types/api.type'

export interface ClientAdvance extends BaseEntity {
  advance_number: string
  client_id: number
  client?: {
    id: number
    code?: string | null
    name_ar?: string | null
    name_en?: string | null
  } | null
  shipment_id?: number | null
  account_id?: number | null
  amount?: string | number | null
  unapplied_amount?: string | number | null
  received_at?: string | null
  reference?: string | null
  notes?: string | null
  account?: {
    id: number
    code: string
    name_ar?: string | null
    name_en?: string | null
  } | null
}

export interface ClientAdvanceListParams extends PaginationParams {
  client_id?: number
  shipment_id?: number
}

/** POST /client-advances — account_id must be a cash/bank posting child account. */
export interface CreateClientAdvancePayload {
  client_id: number
  shipment_id?: number | null
  amount: number
  account_id: number
  received_at?: string
  reference?: string
  notes?: string
}
