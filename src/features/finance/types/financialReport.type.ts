import type { FinanceAccount } from './financeAccount.type'

export interface ReportAccountSummary {
  id?: number | null
  code?: string | null
  name_ar?: string | null
  name_en?: string | null
  type?: string | null
}

export interface StatementEntry {
  date?: string | null
  entry_number?: string | null
  entry_type?: string | null
  description?: string | null
  reference_type?: string | null
  reference_id?: number | null
  debit?: string | number | null
  credit?: string | number | null
  balance?: string | number | null
}

export interface AccountStatementReport {
  account?: ReportAccountSummary | FinanceAccount | null
  from_date?: string | null
  to_date?: string | null
  opening_balance?: string | number | null
  closing_balance?: string | number | null
  entries?: StatementEntry[]
}

export interface ClientStatementReport {
  client?: { id: number; code?: string | null; name_ar?: string | null; name_en?: string | null } | null
  from_date?: string | null
  to_date?: string | null
  opening_balance?: string | number | null
  total_debit?: string | number | null
  total_credit?: string | number | null
  closing_balance?: string | number | null
  entries?: StatementEntry[]
}

export interface TrialBalanceRow {
  account?: ReportAccountSummary | null
  debit_balance?: string | number | null
  credit_balance?: string | number | null
}

export interface TrialBalanceReport {
  as_of_date?: string | null
  accounts?: TrialBalanceRow[]
  total_debit_balance?: string | number | null
  total_credit_balance?: string | number | null
  is_balanced?: boolean
}

export interface ReportSection {
  accounts?: Array<{ account?: ReportAccountSummary | null; balance?: string | number | null }>
  total?: string | number | null
}

export interface ProfitLossReport {
  from_date?: string | null
  to_date?: string | null
  revenue?: ReportSection
  expenses?: ReportSection
  net_profit?: string | number | null
}

export interface BalanceSheetReport {
  as_of_date?: string | null
  assets?: ReportSection
  liabilities?: ReportSection
  equity?: ReportSection
  total_assets?: string | number | null
  total_liabilities_and_equity?: string | number | null
  is_balanced?: boolean
}

export interface ClientsReportRow {
  id: number
  code?: string | null
  name_ar?: string | null
  name_en?: string | null
  phone?: string | null
  is_active?: boolean
  shipments_count?: number | null
  issued_invoices_count?: number | null
  not_issued_count?: number | null
  collected_invoices_count?: number | null
  open_invoices_count?: number | null
}

export interface ReportPaginationMeta {
  total?: number
  per_page?: number
  current_page?: number
  last_page?: number
  from?: number | null
  to?: number | null
}

export interface ClientsReport {
  from_date?: string | null
  to_date?: string | null
  clients?: ClientsReportRow[]
  totals?: {
    shipments_count?: number | null
    issued_invoices_count?: number | null
    not_issued_count?: number | null
    collected_invoices_count?: number | null
    open_invoices_count?: number | null
  }
  meta?: ReportPaginationMeta
}

export interface ShipmentsReportRow {
  shipment_id: number
  transaction_number?: string | null
  invoice_count?: number | null
  total?: string | number | null
  collected?: string | number | null
  remaining?: string | number | null
  client?: {
    id: number
    code?: string | null
    name_ar?: string | null
    name_en?: string | null
  } | null
}

export interface ShipmentsReport {
  from_date?: string | null
  to_date?: string | null
  shipments?: ShipmentsReportRow[]
  totals?: {
    total_all?: string | number | null
    total_collected?: string | number | null
    total_remaining?: string | number | null
  }
  meta?: ReportPaginationMeta
}

export interface UninvoicedFeeRow {
  kind?: 'extra_service' | 'reimbursement' | string
  id: number
  date?: string | null
  paid_at?: string | null
  payment_status?: string | null
  name?: string | null
  amount?: string | number | null
  currency_code?: string | null
  transaction_number?: string | null
  shipment_id?: number | null
  client?: {
    id: number
    code?: string | null
    name_ar?: string | null
    name_en?: string | null
  } | null
}

export interface UninvoicedFeesReport {
  from_date?: string | null
  to_date?: string | null
  rows?: UninvoicedFeeRow[]
  total?: string | number | null
  count?: number | null
}

export type PaidReturnedFeesReport = UninvoicedFeesReport

export interface VehiclesReportRow {
  id: number
  vehicle_code?: string | null
  plate?: string | null
  make?: string | null
  model?: string | null
  is_active?: boolean
  trip_count?: number | null
  income?: string | number | null
  expenses?: string | number | null
  net?: string | number | null
}

export interface VehiclesReport {
  from_date?: string | null
  to_date?: string | null
  vehicles?: VehiclesReportRow[]
  totals?: {
    income?: string | number | null
    expenses?: string | number | null
    net?: string | number | null
    trip_count?: number | null
  }
}

export type OperationalExpenseSource = 'all' | 'general' | 'transport' | 'extra_service'
export type TransportExpenseKind = 'trip' | 'vehicle' | 'general'

export interface OperationalExpenseRow {
  source?: OperationalExpenseSource | string
  kind?: string | null
  id: number
  date?: string | null
  number?: string | null
  name?: string | null
  amount?: string | number | null
  currency_code?: string | null
  account?: string | null
  vehicle?: string | null
  trip_number?: string | null
  created_by?: string | null
}

export interface OperationalExpensesReport {
  from_date?: string | null
  to_date?: string | null
  source?: OperationalExpenseSource | string
  transport_kind?: TransportExpenseKind | string | null
  rows?: OperationalExpenseRow[]
  total?: string | number | null
}
