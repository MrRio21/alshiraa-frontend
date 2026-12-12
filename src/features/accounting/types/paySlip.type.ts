/** A salary / driver settlement pay slip: every line with its date, no journal entries. */
export interface PaySlipLine {
  date: string | null
  title: string
  amount: string
  notes: string | null
}

export interface PaySlipTrip {
  date: string | null
  trip_number: string | null
  from: string | null
  to: string | null
  description: string | null
  amount: string
}

export interface PaySlipInstallment {
  advance_number: string
  request_date: string | null
  sequence: number
  installments_count: number
  due_month: string
  amount: string
}

export interface PaySlip {
  voucher_id: number
  number: string
  type: 'salary' | 'driver_settlement'
  status: 'active' | 'cancelled'
  voucher_date: string | null
  month: string | null
  payroll_run_id: number | null
  cash_account: string | null
  description: string | null
  person: { name: string | null; number: string | null }
  basic_salary: string
  additions: PaySlipLine[]
  deductions: PaySlipLine[]
  additions_total: string
  deductions_total: string
  salary_amount: string
  allowance_amount: string
  allowance_trips: PaySlipTrip[]
  advance_deduction: string
  advance_installments: PaySlipInstallment[]
  net: string
}

export interface PayrollRunRef {
  id: number
  number: string
  month: string
  voucher_date: string | null
  vouchers_count: number
  total: string
}

export type PayrollRunPrintMode = 'summary' | 'detailed'
