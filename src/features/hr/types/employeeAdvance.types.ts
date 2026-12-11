import type { BaseEntity } from '@/types/api.type'

export type EmployeeAdvanceStatus = 'pending' | 'paid' | 'cancelled'

export interface EmployeeAdvanceInstallment {
  sequence: number
  due_month: string
  amount: string
  deducted_amount: string
}

/** طلب سلفة: HR asks, accounting pays it from a payment voucher. */
export interface EmployeeAdvance extends BaseEntity {
  number: string | null
  employee_id: number
  employee?: { id: number; employee_number: string | null; name: string } | null
  amount: string
  installments_count: number
  start_month: string
  request_date: string | null
  reason: string | null
  status: EmployeeAdvanceStatus
  paid_at: string | null
  cancelled_at: string | null
  installments?: EmployeeAdvanceInstallment[]
}

export interface EmployeeAdvanceInput {
  employee_id?: number
  amount: number
  installments_count: number
  installments?: number[]
  start_month: string
  request_date?: string
  reason?: string | null
}

export interface EmployeeAdvanceListParams {
  page?: number
  per_page?: number
  search?: string
  status?: EmployeeAdvanceStatus
  employee_id?: number
}

export interface EmployeeAdvanceDebt {
  paid_remaining: string
  pending_total: string
  total: string
  advances: {
    id: number
    number: string | null
    status: EmployeeAdvanceStatus
    amount: string
    remaining: string
    installments_left: number
  }[]
}
