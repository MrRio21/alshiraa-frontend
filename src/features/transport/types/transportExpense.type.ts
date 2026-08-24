import type { BaseEntity, PaginationParams } from '@/types/api.type'

export type TransportExpenseStatus = 'pending' | 'approved' | 'cancelled'

export interface TransportExpenseUserSummary {
  id: number
  name: string
}

export interface TransportExpense extends BaseEntity {
  transport_trip_id: number
  expense_type: string
  expense_type_label?: string
  amount: string | number
  currency_code: string
  expense_date: string
  status: TransportExpenseStatus
  status_label?: string
  notes?: string | null
  submitted_by?: number | null
  submitted_by_user?: TransportExpenseUserSummary | null
  approved_by?: number | null
  approved_by_user?: TransportExpenseUserSummary | null
  approved_at?: string | null
}

export type TransportExpenseListItem = TransportExpense
export type TransportExpenseDetails = TransportExpense

export interface TransportExpenseListParams extends Omit<PaginationParams, 'status'> {
  search?: string
  status?: TransportExpenseStatus | ''
  expense_type?: string
  sort_by?: 'id' | 'expense_type' | 'expense_date' | 'amount' | 'status' | 'created_at'
  sort_dir?: 'asc' | 'desc'
}

export interface CreateTransportExpensePayload {
  expense_type: string
  amount: number
  currency_code?: string | null
  expense_date: string
  notes?: string | null
}

export type UpdateTransportExpensePayload = Partial<CreateTransportExpensePayload>

export type ApproveTransportExpensePayload = Record<string, never>

export interface CancelTransportExpensePayload {
  notes?: string | null
}
