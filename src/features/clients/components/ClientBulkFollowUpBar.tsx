import { useState } from 'react'
import { UserMinus, UserPlus } from 'lucide-react'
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
import { useBulkAssignClientFollowUp } from '../hooks/useBulkAssignClientFollowUp'
import { useCustomerServiceEmployees } from '../hooks/useCustomerServiceEmployees'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'

interface ClientBulkFollowUpBarProps {
  selectedIds: number[]
  onCleared: () => void
  className?: string
}

export function ClientBulkFollowUpBar({ selectedIds, onCleared, className }: ClientBulkFollowUpBarProps) {
  const [assignOpen, setAssignOpen] = useState(false)
  const [unassignOpen, setUnassignOpen] = useState(false)
  const [employeeId, setEmployeeId] = useState<number | null>(null)
  const { mutate, isPending } = useBulkAssignClientFollowUp()
  const { employees, isLoading: employeesLoading } = useCustomerServiceEmployees({
    enabled: assignOpen,
  })

  const handleAssignOpenChange = (open: boolean) => {
    setAssignOpen(open)
    if (!open) setEmployeeId(null)
  }

  const selectedCount = selectedIds.length
  if (selectedCount === 0) return null

  const runAssign = () => {
    if (employeeId == null) return
    mutate(
      { client_ids: selectedIds, default_follow_up_user_id: employeeId },
      {
        onSuccess: () => {
          handleAssignOpenChange(false)
          onCleared()
        },
      }
    )
  }

  const runUnassign = () => {
    mutate(
      { client_ids: selectedIds, default_follow_up_user_id: null },
      {
        onSuccess: () => {
          setUnassignOpen(false)
          onCleared()
        },
      }
    )
  }

  return (
    <>
      <div
        className={cn(
          'flex flex-col gap-3 border-t border-[#1B4F9C]/15 bg-[#1B4F9C]/5 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between',
          className
        )}
      >
        <p className="text-sm font-medium text-slate-700">
          {t('إجراءات جماعية')}
          <span className="text-slate-400"> · </span>
          {t('{{count}} محدد', { count: selectedCount })}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => setAssignOpen(true)}
            disabled={isPending}
          >
            <UserPlus className="h-3.5 w-3.5" />
            {t('تعيين المتابعة')}
          </button>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => setUnassignOpen(true)}
            disabled={isPending}
          >
            <UserMinus className="h-3.5 w-3.5" />
            {t('إلغاء تعيين المتابعة')}
          </button>
          <button type="button" className="btn-ghost btn-sm" onClick={onCleared} disabled={isPending}>
            {t('إلغاء التحديد')}
          </button>
        </div>
      </div>

      <Dialog open={assignOpen} onOpenChange={handleAssignOpenChange}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t('تعيين المتابعة')}</DialogTitle>
            <DialogDescription>
              {t('اختر موظف خدمة العملاء')} — {t('{{count}} محدد', { count: selectedCount })}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="bulk-follow-up-employee">{t('مسؤول المتابعة')}</Label>
            <select
              id="bulk-follow-up-employee"
              className="input w-full"
              value={employeeId ?? ''}
              disabled={employeesLoading || isPending}
              onChange={(e) => {
                const raw = e.target.value
                setEmployeeId(raw === '' ? null : Number(raw))
              }}
            >
              <option value="">{t('اختر موظف خدمة العملاء')}</option>
              {employees.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
            {!employeesLoading && employees.length === 0 && (
              <p className="text-sm text-slate-500">{t('لا يوجد موظفون نشطون في خدمة العملاء')}</p>
            )}
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => handleAssignOpenChange(false)}>
              {t('إلغاء')}
            </Button>
            <Button type="button" onClick={runAssign} disabled={employeeId == null || isPending}>
              {isPending ? t('جارٍ الحفظ...') : t('تعيين المتابعة')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={unassignOpen} onOpenChange={setUnassignOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t('تأكيد إلغاء تعيين المتابعة')}</DialogTitle>
            <DialogDescription>
              {t('سيتم إلغاء تعيين مسؤول المتابعة للعملاء المحددين. هل تريد المتابعة؟')}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => setUnassignOpen(false)}>
              {t('إلغاء')}
            </Button>
            <Button type="button" variant="destructive" onClick={runUnassign} disabled={isPending}>
              {isPending ? t('جارٍ الحفظ...') : t('تأكيد')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
