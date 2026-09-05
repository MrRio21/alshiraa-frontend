import type { BaseEntity, PaginationParams } from '@/types/api.type'

export type EmployeeAdvanceSettlementType = 'return' | 'general_expense'

export interface EmployeeAdvanceAccountSummary {
  id: number
  code: string
  name_ar?: string | null
  name_en?: string | null
}

export interface EmployeeAdvanceUserSummary {
  id: number
  name?: string | null
  email?: string | null
}

export interface EmployeeAdvanceSettlement {
  id: number
  settlement_type: EmployeeAdvanceSettlementType | string
  amount?: string | number | null
  category?: string | null
  description?: string | null
  settled_at?: string | null
  account?: EmployeeAdvanceAccountSummary | null
}

export interface EmployeeAdvance extends BaseEntity {
  advance_number: string
  user_id: number
  user?: EmployeeAdvanceUserSummary | null
  account?: EmployeeAdvanceAccountSummary | null
  amount?: string | number | null
  outstanding_amount?: string | number | null
  issued_at?: string | null
  reference?: string | null
  notes?: string | null
  settlements?: EmployeeAdvanceSettlement[]
}

export interface EmployeeAdvanceListParams extends PaginationParams {
  user_id?: number
  open_only?: boolean | 0 | 1
}

export interface CreateEmployeeAdvancePayload {
  user_id: number
  amount: number
  account_id: number
  issued_at?: string
  reference?: string
  notes?: string
}

export interface SettleEmployeeAdvancePayload {
  settlement_type: EmployeeAdvanceSettlementType
  amount: number
  /** Required when settlement_type is return (cash/bank posting). */
  account_id?: number
  /** Required when settlement_type is general_expense. */
  category?: string
  /** Required when settlement_type is general_expense; optional for return. */
  description?: string
  settled_at?: string
}
