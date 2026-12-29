import type { InvoiceSide } from '../constants/invoiceSides'
import type { YardRef } from './yardInvoice.type'
import type { PartyType } from './serviceExpense.type'

export type PaymentVoucherType =
  | 'carrier_payment'
  | 'supplier_payment'
  | 'salary'
  | 'employee_advance'
  | 'driver_settlement'
  | 'general_expense'
  | 'vat_payment'
  | 'zakat_payment'
  | 'income_tax_payment'
  | 'service_expense'
  | 'partner_withdrawal'
  | 'deposit_refund'

export const PAYMENT_VOUCHER_TYPES: PaymentVoucherType[] = [
  'carrier_payment',
  'supplier_payment',
  'salary',
  'employee_advance',
  'driver_settlement',
  'general_expense',
  'vat_payment',
  'zakat_payment',
  'income_tax_payment',
  'service_expense',
  'partner_withdrawal',
  'deposit_refund',
]

/** Totals of the active vouchers the list filters match; amounts are null without prices.view. */
export interface PaymentVoucherSummary {
  total_amount: string | null
  active_count: number
  by_type: { type: PaymentVoucherType; count: number; amount: string | null }[]
}

/** What the yards pay. */
export const YARD_VOUCHER_TYPES: PaymentVoucherType[] = ['general_expense', 'supplier_payment', 'deposit_refund', 'employee_advance', 'salary']

/** The types one side pays. */
export const voucherTypesOf = (side: InvoiceSide): PaymentVoucherType[] => (side === 'yards' ? YARD_VOUCHER_TYPES : PAYMENT_VOUCHER_TYPES)

/** The permission that lets a user create and edit vouchers of this type. */
export function voucherTypePermission(type: PaymentVoucherType, side: InvoiceSide = 'transport'): string {
  if (side === 'yards') return `yard-vouchers.${type.replace(/_/g, '-')}`
  // A shipment service expense keeps the shipment services' own permission.
  if (type === 'service_expense') return 'service-expenses.store'
  return `payment-vouchers.${type.replace(/_/g, '-')}`
}

/** carrier_payment → carrier, supplier_payment → supplier. */
export function voucherPartyType(type: PaymentVoucherType): PartyType | null {
  if (type === 'carrier_payment') return 'carrier'
  if (type === 'supplier_payment') return 'supplier'
  return null
}

interface Named {
  id: number
  name_ar: string
  name_en: string | null
}

interface AccountRef extends Named {
  code: string
}

export interface PaymentVoucherAllocation {
  purchase_invoice_id: number
  amount: string | null
  invoice: {
    id: number
    number: string
    invoice_date: string | null
    supplier_invoice_number: string | null
    total: string | null
  } | null
}

export interface PaymentVoucher {
  id: number
  number: string
  /** The yard a yards document belongs to; null on transport's. */
  yard?: YardRef | null
  type: PaymentVoucherType
  voucher_date: string | null
  amount: string | null
  cash_account: AccountRef | null
  description: string | null
  party: Named | null
  carrier_id: number | null
  supplier_id: number | null
  employee_id: number | null
  driver_id: number | null
  client_id?: number | null
  salary_month: string | null
  salary_amount?: string | null
  allowance_amount?: string | null
  advance_deduction?: string | null
  payroll_run_id?: number | null
  employee_advance?: { id: number; number: string | null; amount: string | null; installments_count: number; start_month: string } | null
  expense_account: AccountRef | null
  shipment?: { id: number; transaction_number: string } | null
  service_item?: { id: number; service: { id: number; code: string | null; name_ar: string; name_en: string | null } | null; invoiced: boolean } | null
  transport_trip?: { id: number; trip_number: string } | null
  vehicle?: { id: number; plate_number: string } | null
  allocations?: PaymentVoucherAllocation[]
  has_attachment: boolean
  attachment_name: string | null
  journal_entry: { id: number; entry_number: string; status: string } | null
  status: 'active' | 'cancelled'
  cancelled_at: string | null
  created_at: string | null
}

export interface PaymentVoucherInput {
  type?: PaymentVoucherType
  /** Yards only, and only when new. */
  yard_id?: number
  voucher_date: string
  /** Ignored for a salary: the server computes it from HR (payroll). */
  amount: number
  cash_account_id: number
  description?: string | null
  attachment?: File | null
  remove_attachment?: boolean
  carrier_id?: number
  supplier_id?: number
  employee_id?: number
  driver_id?: number
  client_id?: number
  salary_month?: string
  employee_advance_id?: number
  expense_account_id?: number
  shipment_id?: number | null
  transport_trip_id?: number | null
  vehicle_id?: number | null
  shipment_service_item_id?: number
  /** A partner withdrawal: the partner's current account (stored as the voucher's debited account). */
  partner_account_id?: number
  allocations?: { purchase_invoice_id: number; amount: number }[]
}

export interface PaymentVoucherListParams {
  page?: number
  per_page?: number
  search?: string
  type?: PaymentVoucherType
  yard_id?: number
  from?: string
  to?: string
}

export interface OpenInvoice {
  id: number
  number: string
  invoice_date: string | null
  supplier_invoice_number: string | null
  total: string | null
  paid_amount: string | null
  remaining_amount: string | null
}

/** A carrier / supplier payment with money still on account (not on an invoice). */
export interface PartyAdvance {
  id: number
  number: string
  voucher_date: string | null
  amount: string
  unallocated: string
}

export interface DriverStatement {
  owed: string
  taken: string
  balance: string
}

export interface VoucherPartyOption {
  id: number
  name: string
}

/** An HR advance request waiting for accounting. */
export interface PayableAdvance {
  id: number
  number: string | null
  employee: { id: number; employee_number: string | null; name: string } | null
  amount: string | null
  installments_count: number
  start_month: string
  request_date: string | null
  reason: string | null
}
