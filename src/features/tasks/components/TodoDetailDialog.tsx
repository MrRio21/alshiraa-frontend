import type { ReactNode } from 'react'
import { AlertTriangle, Pencil, Trash2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import {
  canChangeTodoStatus,
  canDeleteTodo,
  canEditTodo,
  formatTodoDate,
  formatTodoOverdueLabel,
  getTodoStatusLabel,
  getTodoStatusVariant,
  isPublicTodo,
  isTodoOverdueMoreThanOneDay,
  TODO_PERMISSIONS,
} from '../constants/todo.constants'
import { useUpdateTodo } from '../hooks/useTodos'
import { TodoStatusSelect } from './TodoStatusSelect'
import type { Todo, TodoStatus } from '../types/todo.type'
import { t } from '@/i18n/t'

interface Props {
  todo: Todo | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onEdit: (todo: Todo) => void
  onDelete: (todo: Todo) => void
  isDeleting?: boolean
}

export function TodoDetailDialog({
  todo,
  open,
  onOpenChange,
  onEdit,
  onDelete,
  isDeleting,
}: Props) {
  const user = useAuthStore((state) => state.user)
  const { mutate: updateTodo, isPending: isUpdating } = useUpdateTodo()

  if (!todo) return null

  const canEdit = canEditTodo(user, todo)
  const canDelete = canDeleteTodo(user, todo)
  const canChangeStatus = canChangeTodoStatus(user, todo)
  const overdue = isTodoOverdueMoreThanOneDay(todo)
  const overdueLabel = formatTodoOverdueLabel(todo)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{todo.name}</DialogTitle>
          <DialogDescription>
            {isPublicTodo(todo) ? t('مهمة عامة مستقلة') : t('مهمة مرتبطة بشحنة')}
          </DialogDescription>
        </DialogHeader>

        {overdue && overdueLabel ? (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {overdueLabel}  {t('— الاستحقاق')} {formatTodoDate(todo.due_at)}
          </div>
        ) : null}

        <div className="space-y-3 text-sm">
          <DetailRow
            label={t('الحالة')}
            value={
              canChangeStatus ? (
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
                    disabled={isUpdating}
                    onChange={(status: TodoStatus) => {
                      if (todo.status === status) return
                      updateTodo({ id: todo.id, payload: { status } })
                    }}
                  />
                </Can>
              ) : (
                <StatusBadge
                  variant={getTodoStatusVariant(todo.status)}
                  label={getTodoStatusLabel(todo.status)}
                />
              )
            }
          />
          <DetailRow label={t('المكلّف')} value={todo.assigned_to_user?.name ?? `#${todo.assigned_to}`} />
          <DetailRow
            label={t('أنشأها')}
            value={todo.created_by_user?.name ?? (todo.created_by ? `#${todo.created_by}` : '—')}
          />
          <DetailRow label={t('الاستحقاق')} value={formatTodoDate(todo.due_at)} />
          <DetailRow label={t('اكتملت')} value={formatTodoDate(todo.completed_at)} />
          <DetailRow label={t('الوصف')} value={todo.description?.trim() ? todo.description : '—'} />
        </div>

        <DialogFooter className="gap-2">
          {canDelete ? (
            <Can permission={TODO_PERMISSIONS.destroy}>
              <Button
                type="button"
                variant="outline"
                className="text-red-600"
                disabled={isDeleting}
                onClick={() => onDelete(todo)}
              >
                <Trash2 className="h-4 w-4" />
                
                {t('حذف')}
              </Button>
            </Can>
          ) : null}
          {canEdit ? (
            <Can permission={TODO_PERMISSIONS.update}>
              <Button type="button" className="btn-primary" onClick={() => onEdit(todo)}>
                <Pencil className="h-4 w-4" />
                
                {t('تعديل')}
              </Button>
            </Can>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-wrap justify-between gap-4 border-b border-slate-100 pb-2 last:border-0 last:pb-0">
      <span className="shrink-0 text-slate-500">{label}</span>
      <span className="min-w-0 break-words text-end font-medium text-slate-800">{value}</span>
    </div>
  )
}
