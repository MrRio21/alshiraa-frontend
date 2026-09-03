import type { BaseEntity, PaginationParams } from '@/types/api.type'

export type TodoStatus = 'pending' | 'completed' | 'cancelled'

export interface TodoUserSummary {
  id: number
  name: string
}

export interface Todo extends BaseEntity {
  name: string
  description?: string | null
  assigned_to: number
  assigned_to_user?: TodoUserSummary | null
  created_by?: number | null
  created_by_user?: TodoUserSummary | null
  due_at?: string | null
  shipment_id?: number | null
  shipment_stage?: string | null
  transaction_number?: string | null
  status: TodoStatus | string
  completed_at?: string | null
}

export interface TodoListParams extends PaginationParams {
  assigned_to?: number
  status?: TodoStatus | string
  /** When set, backend returns only that shipment's todos. Omit for general lists. */
  shipment_id?: number
  /** When true, backend returns only standalone todos (`shipment_id` is null). */
  public?: number | boolean
}

export interface CreateTodoPayload {
  name: string
  description?: string
  assigned_to: number
  due_at?: string
}

export interface UpdateTodoPayload {
  name?: string
  description?: string | null
  assigned_to?: number | null
  due_at?: string | null
  status?: TodoStatus
}
