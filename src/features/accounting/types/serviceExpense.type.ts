export type ServiceExpenseType = 'purchase_invoice' | 'payment_voucher'
export type PaymentMethod = 'cash' | 'credit'
export type PartyType = 'supplier' | 'carrier'

export interface AccountRef {
  id: number
  code: string
  name: string
}

/** A purchase invoice or payment voucher on a service. Amounts are null without `prices.view`. */
/** Totals of the active expenses the list filters match; amounts are null without prices.view. */
export interface ServiceExpenseSummary {
  active_count: number
  total: string | null
  purchase_invoices_total: string | null
  payment_vouchers_total: string | null
}

export interface ServiceExpense {
  id: number
  number: string
  type: ServiceExpenseType
  shipment_service_item_id: number
  expense_date: string
  payment_method: PaymentMethod
  party_type: PartyType | null
  party_id: number | null
  party: { id: number; name_ar: string | null; name_en: string | null } | null
  supplier_invoice_number: string | null
  supplier_invoice_date: string | null
  cash_account: AccountRef | null
  expense_account: AccountRef | null
  taxable: boolean
  tax_rate: string
  subtotal: string | null
  tax_amount: string | null
  total: string | null
  description: string | null
  vehicle?: { id: number; plate_number: string } | null
  /** A supplier / carrier invoice is a real purchase invoice (changed by notes, never edited). */
  purchase_invoice?: { id: number; number: string; due_date: string | null; status: 'active' | 'cancelled' } | null
  lines?: { id: number; description: string; quantity: string; unit_price: string | null; total: string | null }[]
  journal_entry?: { id: number; entry_number: string; status: string } | null
  /** The service it is on (in the all-expenses list). */
  service_item?: {
    id: number
    shipment_id: number
    invoiced_at: string | null
    service: { id: number; name_ar: string | null; name_en: string | null } | null
    shipment: { id: number; transaction_number: string; client: { id: number; name_ar: string | null; name_en: string | null } | null } | null
  } | null
  status: 'active' | 'cancelled'
  created_at: string
  updated_at: string
}

export interface PurchaseInvoiceInput {
  expense_date: string
  party_type: PartyType
  party_id: number
  supplier_invoice_number?: string | null
  supplier_invoice_date?: string | null
  payment_method: PaymentMethod
  cash_account_id?: number | null
  due_date?: string | null
  vehicle_id?: number | null
  taxable: boolean
  description?: string | null
  lines: { description: string; quantity: number; unit_price: number }[]
}

export interface PaymentVoucherInput {
  expense_date: string
  cash_account_id: number
  expense_account_id: number
  amount: number
  vehicle_id?: number | null
  description?: string | null
}

export interface PartyOption {
  id: number
  name: string
}

export interface ServiceExpenseListParams {
  page?: number
  per_page?: number
  search?: string
  type?: ServiceExpenseType
}
