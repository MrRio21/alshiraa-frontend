import type { PartyType } from './serviceExpense.type'

export interface OpeningParty {
  id: number
  name_ar: string
  name_en: string | null
}

export interface OpeningAccountLine {
  account_id: number
  account: { id: number; code: string; name_ar: string; name_en: string | null } | null
  debit: string
  credit: string
}

export interface OpeningClientInvoice {
  id: number
  number: string
  client: OpeningParty | null
  /** The yard the balance belongs to; null: transport's. */
  yard: OpeningParty | null
  reference: string | null
  invoice_date: string | null
  due_date: string | null
  amount: string
  collected_amount: string
  status: 'issued' | 'cancelled'
}

export interface OpeningPartyInvoice {
  id: number
  number: string
  party_type: PartyType
  party: OpeningParty | null
  yard: OpeningParty | null
  reference: string | null
  invoice_date: string | null
  due_date: string | null
  amount: string
  paid_amount: string
  status: 'active' | 'cancelled'
}

export interface OpeningDeposit {
  id: number
  number: string
  client: OpeningParty | null
  /** The yard the balance belongs to; null: transport's. */
  yard: OpeningParty | null
  amount: string
  description: string | null
  status: 'active' | 'cancelled'
}

/** A driver's balance on drivers payable, or an employee's advance with its installments. */
export interface OpeningPartyBalance {
  id: number
  number: string
  party_type: 'driver' | 'employee'
  driver: { id: number; name_ar: string } | null
  employee: { id: number; employee_number: string | null; name_ar: string } | null
  advance: { id: number; number: string | null; installments_count: number; start_month: string } | null
  /** credit: owed to the driver; debit: owed by the driver or the employee. */
  side: 'credit' | 'debit'
  amount: string
  description: string | null
  status: 'active' | 'cancelled'
}

export interface OpeningPartyOption {
  id: number
  code: string | null
  name_ar: string
}

export interface OpeningPartyOptions {
  drivers: OpeningPartyOption[]
  employees: OpeningPartyOption[]
  /** Every yard, whichever the user works in. */
  yards: OpeningPartyOption[]
}

export interface OpeningBalancesOverview {
  /** Set by the first opening balance saved; null before. */
  opening_date: string | null
  accounts: OpeningAccountLine[]
  client_invoices: OpeningClientInvoice[]
  party_invoices: OpeningPartyInvoice[]
  deposits: OpeningDeposit[]
  party_balances: OpeningPartyBalance[]
}

export interface OpeningAccountInput {
  account_id: number
  debit?: string
  credit?: string
}

/** invoice: one open invoice (reference, dates); balance: one receivable/payable figure. */
export type OpeningMode = 'invoice' | 'balance'

export interface OpeningInvoiceInput {
  mode: OpeningMode
  reference?: string
  invoice_date?: string
  due_date?: string
  amount: string
}

export type OpeningItemKind = 'clients' | 'parties' | 'deposits' | 'drivers' | 'advances'

export type OpeningItemInput =
  | ({ kind: 'clients'; client_id: number; yard_id?: number } & OpeningInvoiceInput)
  | ({ kind: 'parties'; party_type: PartyType; party_id: number; yard_id?: number } & OpeningInvoiceInput)
  | { kind: 'deposits'; client_id: number; yard_id?: number; amount: string; description?: string }
  | { kind: 'drivers'; driver_id: number; side: 'credit' | 'debit'; amount: string; description?: string }
  | { kind: 'advances'; employee_id: number; amount: string; installments_count: number; start_month: string; description?: string }

export type OpeningCancelKind = 'client-invoices' | 'party-invoices' | 'deposits' | 'party-balances'
