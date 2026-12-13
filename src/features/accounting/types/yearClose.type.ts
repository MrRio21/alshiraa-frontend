export interface YearClosing {
  id: number
  number: string
  year: number
  revenue: string
  expenses: string
  net_profit: string
  status: 'closed' | 'reopened'
  created_by: string | null
  created_at: string | null
  reopen_reason: string | null
}

export interface YearCloseRow {
  year: number
  finished: boolean
  closing: YearClosing | null
  is_next: boolean
  can_reopen: boolean
}

export interface IncomeStatementLine {
  account_id: number
  code: string
  name_ar: string
  name_en: string
  balance: string
}

export interface YearCloseCheck {
  key: 'depreciation' | 'vat' | 'zakat'
  done: boolean
  message: string
}

/** A year's income statement and the checks before closing it. */
export interface YearClosePreview {
  year: number
  finished: boolean
  revenue: IncomeStatementLine[]
  expenses: IncomeStatementLine[]
  total_revenue: string
  total_expenses: string
  net_profit: string
  checks: YearCloseCheck[]
  can_close: boolean
}
