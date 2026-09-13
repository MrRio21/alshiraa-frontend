import type { AuthUser } from '@/features/auth/types/auth.type'
import { hasRepresentativeQueuePrivilegedRole } from '@/features/shipments/utils/representativeQueue'
import { SUPER_ROLES } from '@/store/authStore'
import type { Todo, TodoStatus } from '../types/todo.type'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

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
  return t(TODO_STATUS_LABELS[status as TodoStatus]) ?? status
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

export type TodoScope = 'my' | 'all'

const ONE_DAY_MS = 24 * 60 * 60 * 1000

export function formatTodoDate(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString(getDateLocale(), {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function isSuperTodoViewer(user: AuthUser | null | undefined): boolean {
  return Boolean(user?.roles?.some((role) => (SUPER_ROLES as readonly string[]).includes(role)))
}

/** Super Admin / Developer start on the system-wide list; everyone else starts on their own. */
export function getDefaultTodoScope(options: {
  canMy: boolean
  canIndex: boolean
  user?: AuthUser | null
}): TodoScope {
  if (options.canIndex && isSuperTodoViewer(options.user)) return 'all'
  if (options.canMy) return 'my'
  return options.canIndex ? 'all' : 'my'
}

export function isOpenTodoStatus(status: string | null | undefined): boolean {
  return status !== 'completed' && status !== 'cancelled'
}

/** Open tasks whose due date passed more than 24 hours ago. */
export function isTodoOverdueMoreThanOneDay(
  todo: Pick<Todo, 'due_at' | 'status'>,
  now = Date.now()
): boolean {
  if (!todo.due_at || !isOpenTodoStatus(todo.status)) return false
  const due = new Date(todo.due_at).getTime()
  if (Number.isNaN(due)) return false
  return now - due > ONE_DAY_MS
}

export function getTodoOverdueDays(
  todo: Pick<Todo, 'due_at' | 'status'>,
  now = Date.now()
): number | null {
  if (!isTodoOverdueMoreThanOneDay(todo, now) || !todo.due_at) return null
  const due = new Date(todo.due_at).getTime()
  return Math.floor((now - due) / ONE_DAY_MS)
}

export function formatTodoOverdueLabel(
  todo: Pick<Todo, 'due_at' | 'status'>,
  now = Date.now()
): string | null {
  const days = getTodoOverdueDays(todo, now)
  if (days == null) return null
  if (days <= 1) return t('متأخر أكثر من يوم')
  if (days === 2) return t('متأخر يومين')
  if (days >= 3 && days <= 10) return `متأخر ${days} أيام`
  return `متأخر ${days} يومًا`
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
