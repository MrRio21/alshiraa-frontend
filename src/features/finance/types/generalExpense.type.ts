import type { BaseEntity, PaginationParams } from '@/types/api.type'

export interface GeneralExpense extends BaseEntity {
  expense_number: string
  category: string
  description: string
  amount?: string | number | null
  currency_code?: string | null
  paid_from?: 'cash' | 'bank' | string | null
  expense_date?: string | null
  reference?: string | null
  notes?: string | null
}

export type GeneralExpenseListParams = PaginationParams

export interface CreateGeneralExpensePayload {
  category: string
  description: string
  amount: number
  paid_from: 'cash' | 'bank'
  expense_date?: string
  reference?: string
  notes?: string
}
