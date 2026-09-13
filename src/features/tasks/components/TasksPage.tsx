import { useMemo, useState } from 'react'
import axios from 'axios'
import {
  AlertCircle,
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  Clock3,
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { UserAvatar } from '@/components/shared/UserAvatar'
import { Can } from '@/components/shared/Can'
import { getErrorMessage } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useAuthStore } from '@/store/authStore'
import { EmployeeUserSelect } from '@/features/shipments/components/shared/EmployeeUserSelect'
import {
  canChangeTodoStatus,
  canDeleteTodo,
  canEditTodo,
  canViewTodo,
  formatTodoDate,
  formatTodoOverdueLabel,
  getDefaultTodoScope,
  getTodoStatusLabel,
  getTodoStatusVariant,
  isTodoOverdueMoreThanOneDay,
  TODO_PERMISSIONS,
  TODO_STATUS_LABELS,
  type TodoScope,
} from '../constants/todo.constants'
import { useDeleteTodo, useMyTodos, useTodos, useUpdateTodo } from '../hooks/useTodos'
import { CreateTodoDialog } from './CreateTodoDialog'
import { TodoDetailDialog } from './TodoDetailDialog'
import { TodoStatusSelect } from './TodoStatusSelect'
import type { Todo, TodoStatus } from '../types/todo.type'
import { t } from '@/i18n/t'

const EMPTY_FILTERS = {
  search: '',
  status: '',
  assigned_to: '',
}

export default function TasksPage() {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const user = useAuthStore((state) => state.user)
  const canMy = hasPermission(TODO_PERMISSIONS.my)
  const canIndex = hasPermission(TODO_PERMISSIONS.index)

  const [page, setPage] = useState(1)
  const [scope, setScope] = useState<TodoScope>(() =>
    getDefaultTodoScope({ canMy, canIndex, user })
  )
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [createOpen, setCreateOpen] = useState(false)
  const [viewingTodoId, setViewingTodoId] = useState<number | null>(null)
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null)
  const debouncedSearch = useDebouncedValue(filters.search, 400)

  const listParams = useMemo(
    () => ({
      page,
      per_page: 10,
      public: 1 as const,
      search: debouncedSearch || undefined,
      status: (filters.status || undefined) as TodoStatus | undefined,
      assigned_to: filters.assigned_to ? Number(filters.assigned_to) : undefined,
    }),
    [page, debouncedSearch, filters]
  )

  const myQuery = useMyTodos(listParams, scope === 'my' && canMy)
  const allQuery = useTodos(listParams, scope === 'all' && canIndex)
  const activeQuery = scope === 'my' ? myQuery : allQuery

  const { mutate: updateTodo, isPending: isUpdating, variables } = useUpdateTodo()
  const { mutate: deleteTodo, isPending: isDeleting, variables: deletingId } = useDeleteTodo()

  const todos = getPaginatedItems(activeQuery.data)
  const total = getTotalCount(activeQuery.data)
  const viewingTodo = todos.find((todo) => todo.id === viewingTodoId) ?? null

  const stats = useMemo(() => {
    const overdue = todos.filter((todo) => isTodoOverdueMoreThanOneDay(todo)).length
    const pending = todos.filter((todo) => todo.status === 'pending').length
    const completed = todos.filter((todo) => todo.status === 'completed').length
    return { overdue, pending, completed }
  }, [todos])

  const activeFiltersCount = Object.entries(filters).filter(
    ([key, value]) => key !== 'search' && Boolean(value)
  ).length

  const resetFilters = () => {
    setFilters(EMPTY_FILTERS)
    setPage(1)
  }

  const changeScope = (next: TodoScope) => {
    if (next === scope) return
    setScope(next)
    setPage(1)
    setFilters((current) => ({ ...current, assigned_to: next === 'my' ? '' : current.assigned_to }))
  }

  if (!canMy && !canIndex) {
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-3 animate-slide-up">
        <AlertCircle className="h-12 w-12 text-amber-500" />
        <p className="font-medium text-amber-800">{t('ليس لديك صلاحية لعرض المهام')}</p>
      </div>
    )
  }

  if (activeQuery.isError) {
    const isForbidden =
      axios.isAxiosError(activeQuery.error) && activeQuery.error.response?.status === 403
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-4 animate-slide-up">
        <AlertCircle className={`h-12 w-12 ${isForbidden ? 'text-amber-500' : 'text-red-500'}`} />
        <p className={`font-medium ${isForbidden ? 'text-amber-800' : 'text-red-600'}`}>
          {isForbidden ? t('ليس لديك صلاحية لعرض المهام') : t('حدث خطأ في تحميل المهام')}
        </p>
        {!isForbidden && (
          <p className="text-sm text-slate-500">
            {getErrorMessage(activeQuery.error, t('تعذر تحميل البيانات'))}
          </p>
        )}
        <button type="button" onClick={() => activeQuery.refetch()} className="btn-primary">
          <RotateCcw className="h-4 w-4" />
          
          {t('إعادة المحاولة')}
        </button>
      </div>
    )
  }

  const setTodoStatus = (todo: Todo, next: TodoStatus) => {
    if (todo.status === next) return
    updateTodo({ id: todo.id, payload: { status: next } })
  }

  const removeTodo = (todo: Todo) => {
    if (!confirm(`حذف المهمة "${todo.name}"؟`)) return
    deleteTodo(todo.id)
  }

  return (
    <div className="animate-slide-up space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <CheckSquare className="h-5 w-5 text-navy-700" />
            <h1 className="text-xl font-bold text-slate-800">
              {scope === 'all' ? t('كل المهام') : t('مهامي')}
            </h1>
          </div>
          <p className="text-sm text-slate-500">
            {scope === 'all'
              ? `عرض مهام النظام بالكامل — ${total} سجل`
              : `المهام المسندة إليك — ${total} سجل`}
          </p>
        </div>
        <Can permission={TODO_PERMISSIONS.store}>
          <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            
            {t('مهمة جديدة')}
          </button>
        </Can>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          icon={CheckSquare}
          value={total}
          label={t('إجمالي النتائج')}
          tone="navy"
        />
        <SummaryCard
          icon={Clock3}
          value={stats.pending}
          label={t('قيد الانتظار (هذه الصفحة)')}
          tone="amber"
        />
        <SummaryCard
          icon={AlertTriangle}
          value={stats.overdue}
          label={t('متأخرة أكثر من يوم')}
          tone="red"
        />
        <SummaryCard
          icon={CheckCircle2}
          value={stats.completed}
          label={t('مكتملة (هذه الصفحة)')}
          tone="green"
        />
      </div>

      <div className="card space-y-4 px-4 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {canMy && canIndex ? (
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              <ScopeButton active={scope === 'all'} onClick={() => changeScope('all')}>
                
                {t('كل المهام')}
              </ScopeButton>
              <ScopeButton active={scope === 'my'} onClick={() => changeScope('my')}>
                
                {t('مهامي')}
              </ScopeButton>
            </div>
          ) : (
            <p className="text-sm font-medium text-slate-600">
              {scope === 'all' ? t('كل المهام') : t('مهامي')}
            </p>
          )}
          {stats.overdue > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700">
              <AlertTriangle className="h-3.5 w-3.5" />
              {stats.overdue}  {t('مهمة متأخرة أكثر من يوم')}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full min-w-0 flex-1 sm:min-w-[200px]">
            <Search className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input pe-10"
              placeholder={t('بحث بالعنوان أو الوصف...')}
              value={filters.search}
              onChange={(e) => {
                setFilters((current) => ({ ...current, search: e.target.value }))
                setPage(1)
              }}
            />
          </div>

          <select
            className="input w-full min-w-0 sm:w-[150px]"
            value={filters.status}
            onChange={(e) => {
              setFilters((current) => ({ ...current, status: e.target.value }))
              setPage(1)
            }}
          >
            <option value="">{t('كل الحالات')}</option>
            {(Object.keys(TODO_STATUS_LABELS) as TodoStatus[]).map((value) => (
              <option key={value} value={value}>
                {t(TODO_STATUS_LABELS[value])}
              </option>
            ))}
          </select>

          {canIndex && scope === 'all' ? (
            <EmployeeUserSelect
              value={filters.assigned_to ? Number(filters.assigned_to) : null}
              onChange={(id) => {
                setFilters((current) => ({
                  ...current,
                  assigned_to: id ? String(id) : '',
                }))
                setPage(1)
              }}
              className="input w-full min-w-0 sm:w-[180px]"
            />
          ) : null}

          {activeFiltersCount > 0 && (
            <button type="button" className="btn-ghost btn-sm" onClick={resetFilters}>
              
              {t('إعادة ضبط')}
              <span className="me-1 text-xs text-navy-700">{activeFiltersCount}  {t('فلتر نشط')}</span>
            </button>
          )}
        </div>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('المهمة')}</th>
                <th className="table-header-cell">{t('المكلّف')}</th>
                <th className="table-header-cell">{t('الاستحقاق')}</th>
                <th className="table-header-cell">{t('الحالة')}</th>
                <th className="table-header-cell w-28">{t('إجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {activeQuery.isLoading ? (
                <TableSkeleton rows={8} cols={5} />
              ) : todos.length === 0 ? (
                <EmptyState
                  title={scope === 'my' ? t('لا توجد مهام مسندة إليك') : t('لا توجد مهام عامة')}
                  description={t('أنشئ مهمة مستقلة أو غيّر عوامل التصفية')}
                  icon={CheckSquare}
                  colSpan={5}
                  action={
                    hasPermission(TODO_PERMISSIONS.store)
                      ? { label: t('مهمة جديدة'), onClick: () => setCreateOpen(true) }
                      : undefined
                  }
                />
              ) : (
                todos.map((todo) => {
                  const busy =
                    (isUpdating && variables?.id === todo.id) ||
                    (isDeleting && deletingId === todo.id)
                  const canView = canViewTodo(user, todo)
                  const canEdit = canEditTodo(user, todo)
                  const canDelete = canDeleteTodo(user, todo)
                  const canChangeStatus = canChangeTodoStatus(user, todo)
                  const overdue = isTodoOverdueMoreThanOneDay(todo)
                  const overdueLabel = formatTodoOverdueLabel(todo)
                  return (
                    <tr
                      key={todo.id}
                      className={cn(
                        'table-row',
                        overdue && 'bg-red-50/80 hover:bg-red-50 even:bg-red-50/70'
                      )}
                    >
                      <td className="table-cell whitespace-normal">
                        <div className="flex items-start gap-2">
                          {overdue ? (
                            <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
                              <AlertTriangle className="h-3.5 w-3.5" />
                            </span>
                          ) : null}
                          <div className="min-w-0">
                            {canView ? (
                              <button
                                type="button"
                                className="font-medium text-navy-700 hover:underline"
                                onClick={() => setViewingTodoId(todo.id)}
                              >
                                {todo.name}
                              </button>
                            ) : (
                              <p className="font-medium text-slate-800">{todo.name}</p>
                            )}
                            {todo.description ? (
                              <p className="mt-0.5 max-w-md truncate text-xs text-slate-500">
                                {todo.description}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <UserAvatar
                            name={todo.assigned_to_user?.name ?? String(todo.assigned_to)}
                            size="sm"
                          />
                          <span>{todo.assigned_to_user?.name ?? `#${todo.assigned_to}`}</span>
                        </div>
                      </td>
                      <td className="table-cell whitespace-normal">
                        <div className="flex flex-col gap-1">
                          <span className={cn('inline-flex items-center gap-1.5', overdue && 'font-medium text-red-700')}>
                            <CalendarClock className={cn('h-3.5 w-3.5', overdue ? 'text-red-500' : 'text-slate-400')} />
                            {formatTodoDate(todo.due_at)}
                          </span>
                          {overdue && overdueLabel ? (
                            <span className="inline-flex w-fit items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                              <AlertTriangle className="h-3 w-3" />
                              {overdueLabel}
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="table-cell">
                        {canChangeStatus ? (
                          <Can
                            permission={TODO_PERMISSIONS.update}
                            fallback={
                              <StatusBadge
                                variant={getTodoStatusVariant(todo.status)}
                                label={getTodoStatusLabel(todo.status)}
                              />
                            }
                          >
                            <TodoStatusSelect
                              todo={todo}
                              disabled={busy}
                              onChange={(next) => setTodoStatus(todo, next)}
                            />
                          </Can>
                        ) : (
                          <StatusBadge
                            variant={getTodoStatusVariant(todo.status)}
                            label={getTodoStatusLabel(todo.status)}
                          />
                        )}
                      </td>
                      <td className="table-cell">
                        <div className="flex flex-wrap items-center gap-1">
                          {canView ? (
                            <Can anyOf={[TODO_PERMISSIONS.show, TODO_PERMISSIONS.my, TODO_PERMISSIONS.index]}>
                              <button
                                type="button"
                                className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
                                title={t('عرض')}
                                onClick={() => setViewingTodoId(todo.id)}
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                            </Can>
                          ) : null}
                          {canEdit ? (
                            <Can permission={TODO_PERMISSIONS.update}>
                              <button
                                type="button"
                                className="rounded-md p-1.5 text-blue-600 hover:bg-blue-50"
                                title={t('تعديل')}
                                disabled={busy}
                                onClick={() => setEditingTodo(todo)}
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                            </Can>
                          ) : null}
                          {canDelete ? (
                            <Can permission={TODO_PERMISSIONS.destroy}>
                              <button
                                type="button"
                                className="rounded-md p-1.5 text-red-600 hover:bg-red-50"
                                title={t('حذف')}
                                disabled={busy}
                                onClick={() => removeTodo(todo)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </Can>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!activeQuery.isLoading && todos.length > 0 && (
        <Pagination meta={activeQuery.data?.meta} onPageChange={setPage} />
      )}

      <CreateTodoDialog open={createOpen} onOpenChange={setCreateOpen} />
      <TodoDetailDialog
        todo={viewingTodo}
        open={Boolean(viewingTodo)}
        onOpenChange={(open) => {
          if (!open) setViewingTodoId(null)
        }}
        onEdit={(todo) => {
          setViewingTodoId(null)
          setEditingTodo(todo)
        }}
        onDelete={(todo) => {
          removeTodo(todo)
          setViewingTodoId(null)
        }}
        isDeleting={isDeleting}
      />
      <CreateTodoDialog
        open={Boolean(editingTodo)}
        onOpenChange={(open) => {
          if (!open) setEditingTodo(null)
        }}
        todo={editingTodo}
      />
    </div>
  )
}

function SummaryCard({
  icon: Icon,
  value,
  label,
  tone,
}: {
  icon: typeof CheckSquare
  value: number
  label: string
  tone: 'navy' | 'amber' | 'red' | 'green'
}) {
  const tones = {
    navy: 'bg-navy-50 text-navy-700',
    amber: 'bg-amber-50 text-amber-700',
    red: 'bg-red-50 text-red-600',
    green: 'bg-green-50 text-green-600',
  }

  return (
    <div className={cn('card flex items-center gap-4 p-4', tone === 'red' && value > 0 && 'border-red-200')}>
      <div className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', tones[tone])}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className={cn('text-2xl font-bold', tone === 'red' && value > 0 ? 'text-red-700' : 'text-slate-800')}>
          {value}
        </p>
        <p className="text-xs text-slate-500">{label}</p>
      </div>
    </div>
  )
}

function ScopeButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors',
        active ? 'bg-white text-navy-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
      )}
    >
      {children}
    </button>
  )
}
