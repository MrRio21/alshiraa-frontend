import type { YardRef } from './yardInvoice.type'
import type { InvoiceNoteLine } from './clientInvoice.type'
import type { PurchaseLineAssetInput } from './fixedAsset.type'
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
  /** After the notes on it (what a new note starts from). */
  current_unit_price?: string | null
  current_total?: string | null
  contract_cost: string | null
  expense_account: (NamedRef & { code: string }) | null
  shipment: { id: number; transaction_number: string } | null
  transport_trip_id: number | null
  trip_number: string | null
  vehicle: { id: number; plate_number: string } | null
  fixed_asset?: { id: number; number: string; name: string } | null
}

export type PurchaseInvoiceNoteType = 'reduction' | 'addition'

export interface PurchaseInvoiceNote {
  id: number
  number: string
  type: PurchaseInvoiceNoteType
  label: string
  formal_label: string
  note_date: string
  /** The lines it re-priced. */
  lines: InvoiceNoteLine[]
  reason: string
  subtotal: string | null
  tax_amount: string | null
  total: string | null
  automatic: boolean
  created_by: string | null
}

export interface PurchaseInvoiceNoteInput {
  type: PurchaseInvoiceNoteType
  note_date: string
  reason: string
  /** Only the lines to change, each with its new unit price. */
  lines: { line_id: number; unit_price: string }[]
}

/** Where the suggested due date comes from. */
export interface PurchasePaymentTerms {
  days: number
  source: 'contract' | 'supplier' | 'cash'
}

/** A purchase invoice from a carrier (trip lines) or a general supplier. Amounts are null without prices.view. */
/** Totals of the active invoices the list filters match; amounts are null without prices.view. */
export interface PurchaseInvoiceSummary {
  active_count: number
  balance_total: string | null
  paid: string | null
  remaining: string | null
}

export interface PurchaseInvoice {
  id: number
  number: string
  party_type: PartyType
  party_id: number
  party: NamedRef | null
  /** The yard a yards document belongs to; null on transport's. */
  yard?: YardRef | null
  invoice_date: string
  due_date: string | null
  payment_method: PaymentMethod
  /** An opening balance: managed from the opening balances page only. */
  is_opening?: boolean
  cash_account: (NamedRef & { code: string }) | null
  supplier_invoice_number: string | null
  supplier_invoice_date: string | null
  taxable: boolean
  tax_rate: string
  subtotal: string | null
  tax_amount: string | null
  total: string | null
  /** Net of the invoice after its reduction / addition notes. */
  balance_subtotal: string | null
  balance_total: string | null
  paid_amount: string | null
  remaining_amount: string | null
  payment_status: 'unpaid' | 'partial' | 'paid'
  /** The vouchers that paid it (on its own page). */
  payments?: { id: number; number: string; voucher_date: string; cash_account: string | null; amount: string | null }[]
  description: string | null
  lines_count: number | null
  lines?: PurchaseInvoiceLine[]
  invoice_notes?: PurchaseInvoiceNote[]
  journal_entry: { id: number; entry_number: string; status: string } | null
  status: 'active' | 'cancelled'
  cancelled_at: string | null
  created_at: string
}

export interface PurchaseInvoiceListParams extends PaginationParams {
  search?: string
  party_type?: PartyType
  yard_id?: number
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
  /** Empty when the line buys a fixed asset (its category's cost account). */
  expense_account_id: number | null
  shipment_id?: number | null
  transport_trip_id?: number | null
  /** Charge the line to a vehicle (empty + a trip = the trip's vehicle). */
  vehicle_id?: number | null
  asset?: PurchaseLineAssetInput | null
}

export interface PurchaseInvoiceInput {
  /** Yards only. */
  yard_id?: number
  party_type: PartyType
  party_id: number
  invoice_date: string
  payment_method: PaymentMethod
  due_date: string | null
  cash_account_id: number | null
  supplier_invoice_number: string | null
  supplier_invoice_date: string | null
  taxable: boolean
  description: string | null
  lines: CarrierLineInput[] | SupplierLineInput[]
}

/** Data outside the journal entry, edited in place. */
export interface PurchaseInvoiceDetailsInput {
  supplier_invoice_number?: string | null
  supplier_invoice_date?: string | null
  description?: string | null
  due_date?: string | null
}
