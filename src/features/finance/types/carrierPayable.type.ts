import type { PaginationParams } from '@/types/api.type'

export interface CarrierPayableParty {
  id: number
  code?: string | null
  name_ar?: string | null
  name_en?: string | null
}

export interface CarrierPayableSummary {
  id: number
  carrier_code?: string | null
  name_ar?: string | null
  name_en?: string | null
  phone?: string | null
  email?: string | null
  contact_person_name?: string | null
  accrued_total: string
  paid_total: string
  remaining_total: string
  open_items_count: number
  currency_code?: string | null
}

export interface CarrierPayableOrderItem {
  id: number
  order_number: string
  shipment_id?: number | null
  transaction_number?: string | null
  client?: CarrierPayableParty | null
  accrued_amount: string
  paid_amount: string
  remaining_amount: string
  currency_code?: string | null
}

export interface CarrierPayablePayment {
  id: number
  transport_order_id: number
  order_number?: string | null
  amount: string
  paid_at?: string | null
  notes?: string | null
  account?: {
    id: number
    code: string
    name_ar?: string | null
    name_en?: string | null
  } | null
  created_by?: {
    id: number
    name?: string | null
  } | null
}

export interface CarrierPayableDetail extends CarrierPayableSummary {
  items: CarrierPayableOrderItem[]
  payments: CarrierPayablePayment[]
}

export interface CarrierPayableListParams extends PaginationParams {
  search?: string
  status?: 'outstanding' | 'paid' | 'all'
}

export interface PayCarrierPayablePayload {
  transport_order_id: number
  account_id: number
  amount?: number
  paid_at?: string
  notes?: string
}
