import type { AuthUser } from '@/features/auth/types/auth.type'
import { hasRepresentativeQueuePrivilegedRole } from '@/features/shipments/utils/representativeQueue'
import type { Todo, TodoStatus } from '../types/todo.type'

export const TODO_PERMISSIONS = {
  index: 'todos.index',
  my: 'todos.my',
  show: 'todos.show',
  store: 'todos.store',
  update: 'todos.update',
  destroy: 'todos.destroy',
} as const

export const TODO_STATUS_LABELS: Record<TodoStatus, string> = {
  pending: 'قيد الانتظار',
  completed: 'مكتملة',
  cancelled: 'ملغاة',
}

export function getTodoStatusLabel(status: string | null | undefined): string {
  if (!status) return '—'
  return TODO_STATUS_LABELS[status as TodoStatus] ?? status
}

export function getTodoStatusVariant(
  status: string | null | undefined
): 'success' | 'warning' | 'danger' | 'neutral' | 'info' {
  switch (status) {
    case 'completed':
      return 'success'
    case 'pending':
      return 'warning'
    case 'cancelled':
      return 'danger'
    default:
      return 'neutral'
  }
}

/** Standalone / public todos — exclude shipment-linked rows on this page. */
export function isPublicTodo(todo: { shipment_id?: number | null }): boolean {
  return todo.shipment_id == null
}

export function formatTodoDate(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('ar-SA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function toDatetimeLocalValue(value: string | null | undefined): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function isPrivilegedTodoUser(user: AuthUser | null | undefined): boolean {
  return hasRepresentativeQueuePrivilegedRole(user)
}

export function isTodoCreator(user: AuthUser | null | undefined, todo: Todo): boolean {
  return Boolean(user) && todo.created_by === user?.id
}

export function isTodoAssignee(user: AuthUser | null | undefined, todo: Todo): boolean {
  return Boolean(user) && todo.assigned_to === user?.id
}

/** Matches backend assertCanView: privileged, creator, or assignee. */
export function canViewTodo(user: AuthUser | null | undefined, todo: Todo): boolean {
  return isPrivilegedTodoUser(user) || isTodoCreator(user, todo) || isTodoAssignee(user, todo)
}

/** Matches backend assertCanEdit: privileged or creator. */
export function canEditTodo(user: AuthUser | null | undefined, todo: Todo): boolean {
  return isPrivilegedTodoUser(user) || isTodoCreator(user, todo)
}

export function canDeleteTodo(user: AuthUser | null | undefined, todo: Todo): boolean {
  return canEditTodo(user, todo)
}

/** Matches backend assertCanChangeStatus: privileged, creator, or assignee. */
export function canChangeTodoStatus(user: AuthUser | null | undefined, todo: Todo): boolean {
  return isPrivilegedTodoUser(user) || isTodoCreator(user, todo) || isTodoAssignee(user, todo)
}
