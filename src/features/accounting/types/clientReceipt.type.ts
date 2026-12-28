import type { YardRef } from './yardInvoice.type'
import type { PaginationParams } from '@/types/api.type'

interface NamedRef {
  id: number
  name_ar: string | null
  name_en: string | null
}

/** Where the money is: a cash / bank account, or the client's deposit balance. */
export type ClientReceiptSource = 'cash' | 'deposits'

export interface ClientReceiptAllocation {
  client_invoice_id: number
  amount: string
  invoice: { id: number; number: string; invoice_date: string | null; shipment: string | null } | null
}

/** A client receipt (سند قبض) on one or more of the client's invoices. */
export interface ClientReceipt {
  id: number
  number: string
  status: 'active' | 'cancelled'
  client_id: number
  client: (NamedRef & { code: string | null }) | null
  /** The yard a yards document belongs to; null on transport's. */
  yard?: YardRef | null
  /** Taken as a cash yard invoice was issued: cancelled with that invoice only. */
  issued_with_invoice?: boolean
  receipt_date: string
  amount: string
  source: ClientReceiptSource
  cash_account: (NamedRef & { code: string }) | null
  description: string | null
  has_attachment: boolean
  attachment_name: string | null
  allocations_count?: number
  allocations?: ClientReceiptAllocation[]
  created_by?: string | null
  cancelled_at: string | null
  created_at: string | null
}

export interface ClientReceiptListParams extends PaginationParams {
  search?: string
  client_id?: number
  yard_id?: number
}

export interface OpenClientInvoice {
  id: number
  number: string
  invoice_date: string | null
  shipment: string | null
  balance_total: string
  collected_amount: string
  remaining_amount: string
}

export interface OpenClientInvoices {
  deposit_balance: string
  invoices: OpenClientInvoice[]
}

export interface ClientReceiptInput {
  /** Yards only, and only when new. */
  yard_id?: number
  client_id?: number
  receipt_date: string
  source: ClientReceiptSource
  cash_account_id: number | null
  description: string | null
  allocations: { client_invoice_id: number; amount: number }[]
  attachment?: File | null
  remove_attachment?: boolean
}
