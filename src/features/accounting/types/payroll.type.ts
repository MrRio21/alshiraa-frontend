/** One row of the payroll (مسير المرتبات), computed by the server from HR. */
export interface PayrollLine {
  employee_id: number
  employee_number: string | null
  name: string
  driver_id: number | null
  compensation_type: string | null
  basic: string
  additions: string
  deductions: string
  salary: string
  allowance: string
  advance_due: string
  advance_deduction: string
  advance_carried: string
  net: string
  /** `yard_id`: the yard that paid it; null for transport. */
  paid_voucher: { id: number; number: string; amount: string | null; yard_id?: number | null } | null
  /** Paid a salary but no HR contract is in force during the month: cannot be paid. */
  missing_contract?: boolean
  payable: boolean
}

/** What makes up one employee's pay: contract, HR lines, trip allowances not paid yet. */
export interface PayrollLineDetails {
  contract: { id: number; number: string | null; start_date: string | null; end_date: string | null; basic_salary: string } | null
  adjustments: { id: number; kind: 'addition' | 'deduction'; title: string; amount: string; notes: string | null }[]
  /** null when the allowances are not paid with the salary */
  allowance: { lines: import('./financialReport.type').StatementLine[]; balance: string } | null
}

export interface PayrollPreview {
  month: string
  allowance_with_salary: boolean
  deduction_source: 'salary' | 'allowance' | 'both'
  lines: PayrollLine[]
  /** Transport's payroll only: how many wait for their yard to pay them. */
  paid_by_yards?: number
  totals: { salary: string; allowance: string; advance_deduction: string; net: string; payable_net: string }
}

export interface PayrollPayInput {
  /** The yard paying its own employees. */
  yard_id?: number
  month: string
  voucher_date: string
  cash_account_id: number
  employee_ids: number[]
  description?: string | null
}

export interface PayrollRunResult {
  id: number
  number: string
  month: string
  vouchers_count: number
  total: string
}
