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
  amount: string
  description: string | null
  status: 'active' | 'cancelled'
}

export interface OpeningBalancesOverview {
  /** Set by the first opening balance saved; null before. */
  opening_date: string | null
  accounts: OpeningAccountLine[]
  client_invoices: OpeningClientInvoice[]
  party_invoices: OpeningPartyInvoice[]
  deposits: OpeningDeposit[]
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

export type OpeningItemKind = 'clients' | 'parties' | 'deposits'

export type OpeningItemInput =
  | ({ kind: 'clients'; client_id: number } & OpeningInvoiceInput)
  | ({ kind: 'parties'; party_type: PartyType; party_id: number } & OpeningInvoiceInput)
  | { kind: 'deposits'; client_id: number; amount: string; description?: string }

export type OpeningCancelKind = 'client-invoices' | 'party-invoices' | 'deposits'
