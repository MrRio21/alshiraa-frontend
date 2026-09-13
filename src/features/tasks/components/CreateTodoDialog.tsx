import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { EmployeeUserSelect } from '@/features/shipments/components/shared/EmployeeUserSelect'
import { hasRepresentativeQueuePrivilegedRole } from '@/features/shipments/utils/representativeQueue'
import { useAuthStore } from '@/store/authStore'
import { TODO_STATUS_LABELS, toDatetimeLocalValue } from '../constants/todo.constants'
import { useCreateTodo, useUpdateTodo } from '../hooks/useTodos'
import type { Todo, TodoStatus } from '../types/todo.type'
import { t } from '@/i18n/t'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  todo?: Todo | null
}

export function CreateTodoDialog({ open, onOpenChange, todo = null }: Props) {
  const currentUser = useAuthStore((state) => state.user)
  const canAssignOthers = hasRepresentativeQueuePrivilegedRole(currentUser)
  const isEdit = Boolean(todo)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [assignedTo, setAssignedTo] = useState<number | null>(currentUser?.id ?? null)
  const [dueAt, setDueAt] = useState('')
  const [status, setStatus] = useState<TodoStatus>('pending')
  const { mutate: createTodo, isPending: isCreating } = useCreateTodo()
  const { mutate: updateTodo, isPending: isUpdating } = useUpdateTodo()
  const isPending = isCreating || isUpdating

  useEffect(() => {
    if (!open) return
    setName(todo?.name ?? '')
    setDescription(todo?.description ?? '')
    setAssignedTo(todo?.assigned_to ?? currentUser?.id ?? null)
    setDueAt(toDatetimeLocalValue(todo?.due_at))
    setStatus((todo?.status as TodoStatus) || 'pending')
  }, [open, todo, currentUser?.id])

  const close = () => {
    if (isPending) return
    onOpenChange(false)
  }

  const confirm = () => {
    const assigneeId = canAssignOthers ? assignedTo : (currentUser?.id ?? null)
    if (!name.trim() || !assigneeId) return

    if (isEdit && todo) {
      updateTodo(
        {
          id: todo.id,
          payload: {
            name: name.trim(),
            description: description.trim() || null,
            assigned_to: canAssignOthers ? assigneeId : undefined,
            due_at: dueAt ? new Date(dueAt).toISOString() : null,
            status,
          },
        },
        { onSuccess: () => onOpenChange(false) }
      )
      return
    }

    createTodo(
      {
        name: name.trim(),
        description: description.trim() || undefined,
        assigned_to: assigneeId,
        due_at: dueAt ? new Date(dueAt).toISOString() : undefined,
      },
      { onSuccess: () => onOpenChange(false) }
    )
  }

  const assigneeLockedLabel = isEdit
    ? (todo?.assigned_to_user?.name ?? currentUser?.name ?? '')
    : (currentUser?.name ?? '')

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? t('تعديل المهمة') : t('مهمة عامة جديدة')}</DialogTitle>
          <DialogDescription>
            {canAssignOthers
              ? t('مهمة مستقلة غير مرتبطة بشحنة. يمكن تعيينها لك أو لموظف آخر.')
              : t('مهمة مستقلة غير مرتبطة بشحنة. تُنشأ باسمك فقط.')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          <div>
            <Label htmlFor="todo-name">{t('العنوان')}</Label>
            <input
              id="todo-name"
              className="input mt-1 w-full"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('مثال: مراجعة العقد')}
            />
          </div>
          <div>
            <Label htmlFor="todo-description">{t('الوصف')}</Label>
            <textarea
              id="todo-description"
              className="input mt-1 min-h-[80px] w-full"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('اختياري')}
            />
          </div>
          <div>
            <Label>{t('المكلّف')}</Label>
            {canAssignOthers ? (
              <EmployeeUserSelect
                value={assignedTo}
                onChange={setAssignedTo}
                selectedLabel={todo?.assigned_to_user?.name ?? currentUser?.name}
                className="input mt-1 w-full"
              />
            ) : (
              <input
                className="input mt-1 w-full bg-slate-50"
                value={assigneeLockedLabel}
                readOnly
                disabled
              />
            )}
          </div>
          {isEdit ? (
            <div>
              <Label htmlFor="todo-status">{t('الحالة')}</Label>
              <select
                id="todo-status"
                className="input mt-1 w-full"
                value={status}
                onChange={(e) => setStatus(e.target.value as TodoStatus)}
              >
                {(Object.keys(TODO_STATUS_LABELS) as TodoStatus[]).map((value) => (
                  <option key={value} value={value}>
                    {t(TODO_STATUS_LABELS[value])}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <div>
            <Label htmlFor="todo-due">{t('الاستحقاق')}</Label>
            <input
              id="todo-due"
              type="datetime-local"
              className="input mt-1 w-full"
              value={dueAt}
              onChange={(e) => setDueAt(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" disabled={isPending} onClick={close}>
            
            {t('إلغاء')}
          </Button>
          <Button
            type="button"
            className="btn-primary"
            disabled={
              isPending ||
              !name.trim() ||
              !(canAssignOthers ? assignedTo : currentUser?.id)
            }
            onClick={confirm}
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {isEdit ? t('حفظ') : t('إنشاء')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
