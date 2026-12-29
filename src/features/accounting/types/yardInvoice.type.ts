import type { PaginationParams } from '@/types/api.type'
import type { AccountOption } from './account.type'
import type { ClientInvoiceStatus } from './clientInvoice.type'

export interface YardRef {
  id: number
  name_ar: string
  name_en: string | null
}

interface ClientRef extends YardRef {
  code: string | null
}

export interface YardInvoiceListParams extends PaginationParams {
  search?: string
  yard_id?: number
  client_id?: number
  status?: ClientInvoiceStatus
}

/** The user's own yards, and the cash boxes / banks yards take money into. */
export interface YardInvoiceOptions {
  yards: YardRef[]
  cash_accounts: AccountOption[]
}

/** One client's exits from one yard, not yet invoiced. */
export interface ReadyYardExits {
  client: ClientRef
  yard: YardRef
  /** An unregistered person: each has their own row and invoice. */
  customer_id_number: string | null
  is_cash: boolean
  exits: number
  amount: string
  last_exited_at: string
}

export interface YardExitCharge {
  /** storage, service:{id}, services or extra. */
  key: string
  description: string
  quantity: string
  /** The calculated price: the least it can be invoiced at. */
  price: string
  total: string
}

export interface BillableYardExit {
  id: number
  entry_number: string
  container: string | null
  entered_at: string | null
  exited_at: string
  storage_days: number
  total: string
  charges: YardExitCharge[]
}

export interface BillableYardExits {
  client: ClientRef
  yard: YardRef
  /** The unregistered person the exits are of. */
  customer?: { name: string; phone: string; id_number: string } | null
  /** 0 = a cash client: the invoice is paid as it is issued. */
  credit_days: number
  /** What the client has on deposit in this yard. */
  deposit_balance: string
  tax_rate: string
  exits: BillableYardExit[]
}

export interface YardInvoicePayment {
  source: 'cash' | 'deposits'
  cash_account_id: number | null
  /** Typed by the issuer; must equal the invoice total. */
  received_amount: string
}

export interface YardInvoiceInput {
  client_id: number
  yard_id: number
  invoice_date: string
  notes: string | null
  exit_ids: number[]
  /** Only the raised prices. */
  prices: { yard_exit_id: number; key: string; unit_price: string }[]
  /** Cash clients only. */
  payment?: YardInvoicePayment | { later: true }
  /** Also confirm that the containers left; both or neither. */
  confirm_exit?: true
}
