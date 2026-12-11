import type { BaseEntity } from '@/types/api.type'

export type SalaryAdjustmentKind = 'addition' | 'deduction'

/** A monthly salary addition / deduction (HR); locked once the month is paid. */
export interface SalaryAdjustment extends BaseEntity {
  employee_id: number
  employee?: { id: number; employee_number: string | null; name: string } | null
  month: string
  kind: SalaryAdjustmentKind
  title: string
  amount: string
  notes: string | null
  locked: boolean
}

export interface SalaryAdjustmentInput {
  employee_id?: number
  month: string
  kind: SalaryAdjustmentKind
  title: string
  amount: number
  notes?: string | null
}

export interface SalaryAdjustmentListParams {
  page?: number
  per_page?: number
  search?: string
  month?: string
  kind?: SalaryAdjustmentKind
  employee_id?: number
}

export const SALARY_ADJUSTMENT_KIND_LABELS: Record<SalaryAdjustmentKind, string> = {
  addition: 'إضافة',
  deduction: 'خصم',
}
