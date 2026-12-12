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
  paid_voucher: { id: number; number: string; amount: string | null } | null
  /** Paid a salary but no HR contract is in force during the month: cannot be paid. */
  missing_contract?: boolean
  payable: boolean
}

export interface PayrollPreview {
  month: string
  allowance_with_salary: boolean
  deduction_source: 'salary' | 'allowance' | 'both'
  lines: PayrollLine[]
  totals: { salary: string; allowance: string; advance_deduction: string; net: string; payable_net: string }
}

export interface PayrollPayInput {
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
