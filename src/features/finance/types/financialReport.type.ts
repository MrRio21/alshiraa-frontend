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
