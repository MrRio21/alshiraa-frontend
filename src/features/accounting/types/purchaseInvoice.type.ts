import type { PaginationParams } from '@/types/api.type'
import type { PartyType, PaymentMethod } from './serviceExpense.type'

interface NamedRef {
  id: number
  name_ar: string | null
  name_en: string | null
}

export interface PurchaseInvoiceLine {
  id: number
  description: string
  quantity: string
  unit_price: string | null
  total: string | null
  contract_cost: string | null
  expense_account: (NamedRef & { code: string }) | null
  shipment: { id: number; transaction_number: string } | null
  transport_trip_id: number | null
  trip_number: string | null
}

/** A purchase invoice from a carrier (trip lines) or a general supplier. Amounts are null without prices.view. */
export interface PurchaseInvoice {
  id: number
  number: string
  party_type: PartyType
  party_id: number
  party: NamedRef | null
  invoice_date: string
  payment_method: PaymentMethod
  cash_account: (NamedRef & { code: string }) | null
  supplier_invoice_number: string | null
  supplier_invoice_date: string | null
  taxable: boolean
  tax_rate: string
  subtotal: string | null
  tax_amount: string | null
  total: string | null
  paid_amount: string | null
  remaining_amount: string | null
  payment_status: 'unpaid' | 'partial' | 'paid'
  description: string | null
  lines_count: number | null
  lines?: PurchaseInvoiceLine[]
  journal_entry: { id: number; entry_number: string; status: string } | null
  status: 'active' | 'cancelled'
  cancelled_at: string | null
  created_at: string
}

export interface PurchaseInvoiceListParams extends PaginationParams {
  search?: string
  party_type?: PartyType
}

/** A carrier trip in the picker: stored contract cost and today's contract price. */
export interface BillableTrip {
  id: number
  trip_number: string
  status: string | null
  date: string | null
  transport_order_id: number
  order_number: string | null
  shipment: { id: number; transaction_number: string; client: NamedRef | null } | null
  from: string | null
  to: string | null
  vehicle: string | null
  driver: NamedRef | null
  stored_cost: string | null
  current_cost: string | null
  cost_changed: boolean
}

export interface BillableTripParams {
  carrier_id: number
  from?: string
  to?: string
  search?: string
}

export interface CarrierLineInput {
  transport_trip_id: number
  use_current_price?: boolean
  unit_price?: number | null
}

export interface SupplierLineInput {
  description: string
  quantity: number
  unit_price: number
  expense_account_id: number
  shipment_id?: number | null
  transport_trip_id?: number | null
}

export interface PurchaseInvoiceInput {
  party_type?: PartyType
  party_id?: number
  invoice_date: string
  payment_method: PaymentMethod
  cash_account_id: number | null
  supplier_invoice_number: string | null
  supplier_invoice_date: string | null
  taxable: boolean
  description: string | null
  lines: CarrierLineInput[] | SupplierLineInput[]
}
