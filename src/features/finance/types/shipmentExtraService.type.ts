import type { BaseEntity, PaginationParams } from '@/types/api.type'

export interface ShipmentExtraServiceTypeRef {
  id: number
  code?: string | null
  name_ar?: string | null
  name_en?: string | null
}

export interface ShipmentExtraServiceExpense {
  id: number
  shipment_extra_service_id?: number
  amount?: string | number | null
  expense_date?: string | null
  notes?: string | null
  account?: {
    id: number
    code: string
    name_ar?: string | null
    name_en?: string | null
  } | null
  journal_entry?: {
    id?: number
    entry_number?: string | null
  } | null
  expensed_at?: string | null
  expensed_by?: {
    id: number
    name?: string | null
  } | null
}

export interface ShipmentExtraService extends BaseEntity {
  shipment_id: number
  extra_service_type_id?: number | null
  extra_service_type?: ShipmentExtraServiceTypeRef | null
  shipment?: {
    id: number
    transaction_number?: string | null
    client?: {
      id: number
      code?: string | null
      name_ar?: string | null
      name_en?: string | null
    } | null
  } | null
  name: string
  price?: string | number | null
  currency_code?: string | null
  notes?: string | null
  client_invoice_id?: number | null
  is_invoiced?: boolean
  expenses?: ShipmentExtraServiceExpense[]
  expense_count?: number | null
  expense_total?: string | number | null
  expense_amount?: string | number | null
  expense_date?: string | null
  expense_notes?: string | null
  is_expensed?: boolean
  expense_account?: {
    id: number
    code: string
    name_ar?: string | null
    name_en?: string | null
  } | null
  expense_journal_entry?: {
    id?: number
    entry_number?: string | null
  } | null
  expensed_at?: string | null
  expensed_by?: {
    id: number
    name?: string | null
  } | null
  created_by?: {
    id: number
    name?: string | null
  } | null
}

export interface ShipmentExtraServiceListParams extends PaginationParams {
  shipment_id?: number
  transaction_number?: string
  invoiced?: boolean
}

export interface CreateShipmentExtraServicePayload {
  shipment_id: number
  extra_service_type_id: number
  transaction_number?: string
  name: string
  price: number
  currency_code?: string
  notes?: string | null
}

export interface UpdateShipmentExtraServicePayload {
  extra_service_type_id?: number
  name?: string
  price?: number
  currency_code?: string
  notes?: string | null
}

export interface ExpenseShipmentExtraServicePayload {
  amount: number
  account_id: number
  expense_date?: string
  notes?: string | null
}
