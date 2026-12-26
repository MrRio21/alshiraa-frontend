import { formatDate } from '@/lib/formatDate'
import { useState } from 'react'
import { Loader2, RotateCcw, UserX } from 'lucide-react'
import { getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FormSectionCard } from '@/features/transport/components/shared/FormSectionCard'
import { useReinstateEmployee, useTerminateEmployee } from '../hooks/useEmployeeRecord'
import { TERMINATION_REASON_OPTIONS, getTerminationReasonLabel } from '../utils/hrEnums'
import { EmployeeStatusPill } from './EmployeeStatusPill'
import type { Employee, TerminationReason } from '../types/hr.types'
import { t } from '@/i18n/t'

const today = () => new Date().toISOString().slice(0, 10)

/** Service status on the employee's page: end the service (date + reason) or bring the employee back. */
export function EmployeeServicePanel({ employee }: { employee: Employee }) {
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const reinstate = useReinstateEmployee()
  const [open, setOpen] = useState(false)
  const canManage = hasPermission('employees.terminate')
  const active = employee.status === 'active'

  return (
    <FormSectionCard icon={<UserX className="h-5 w-5" />} title={t('الخدمة')}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5 text-sm">
          <div className="flex items-center gap-2">
            <EmployeeStatusPill status={employee.status} />
            <span className="text-slate-500">
              {t('تاريخ التوظيف')}: <span dir="ltr">{formatDate(employee.hire_date)}</span>
            </span>
          </div>
          {!active && (
            <div className="space-y-0.5 text-slate-600" data-testid="termination-details">
              <div>
                {t('تاريخ إنهاء الخدمة')}: <span dir="ltr">{formatDate(employee.termination_date)}</span>
                {' · '}
                {t('السبب')}: {getTerminationReasonLabel(employee.termination_reason)}
              </div>
              {employee.termination_notes && <div className="text-slate-500">{employee.termination_notes}</div>}
            </div>
          )}
        </div>
        {canManage &&
          (active ? (
            <Button type="button" variant="outline" className="text-red-700 border-red-200 hover:bg-red-50" onClick={() => setOpen(true)}>
              <UserX className="h-4 w-4 ms-2" />
              {t('إنهاء خدمة')}
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              disabled={reinstate.isPending}
              onClick={() => {
                if (confirm(t('إعادة الموظف للخدمة؟ حساب الدخول يظل موقوفاً حتى يُفعَّل من شاشة المستخدمين.'))) {
                  reinstate.mutate(employee.id)
                }
              }}
            >
              {reinstate.isPending ? <Loader2 className="h-4 w-4 animate-spin ms-2" /> : <RotateCcw className="h-4 w-4 ms-2" />}
              {t('إعادة للخدمة')}
            </Button>
          ))}
      </div>
      {open && <TerminateDialog employee={employee} onClose={() => setOpen(false)} />}
    </FormSectionCard>
  )
}

function TerminateDialog({ employee, onClose }: { employee: Employee; onClose: () => void }) {
  const terminate = useTerminateEmployee()
  const [date, setDate] = useState(today())
  const [reason, setReason] = useState<TerminationReason | ''>('')
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const submit = () => {
    if (!reason) {
      setErrors({ termination_reason: t('اختر سبب إنهاء الخدمة') })
      return
    }
    setErrors({})
    terminate.mutate(
      { employeeId: employee.id, data: { termination_date: date, termination_reason: reason, termination_notes: notes.trim() || null } },
      {
        onSuccess: onClose,
        onError: (error) => {
          const v = getValidationErrors(error)
          if (v) setErrors(Object.fromEntries(Object.entries(v).map(([k, m]) => [k, m[0] ?? ''])))
        },
      }
    )
  }

  return (
    <Dialog open onOpenChange={(value) => !value && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t('إنهاء خدمة')}: {employee.name_ar}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-slate-500">
            {t('لن يُصرف للموظف مرتب بعد شهر إنهاء الخدمة، وسيُوقف حساب الدخول الخاص به.')}
          </p>
          <div className="space-y-2">
            <Label htmlFor="termination_date">{t('تاريخ إنهاء الخدمة')}</Label>
            <Input id="termination_date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            {errors.termination_date && <p className="text-xs text-red-600">{errors.termination_date}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="termination_reason">{t('السبب')}</Label>
            <select
              id="termination_reason"
              className="input w-full"
              value={reason}
              onChange={(e) => setReason(e.target.value as TerminationReason | '')}
            >
              <option value="">{t('اختر السبب')}</option>
              {TERMINATION_REASON_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {t(o.label)}
                </option>
              ))}
            </select>
            {errors.termination_reason && <p className="text-xs text-red-600">{errors.termination_reason}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="termination_notes">{t('ملاحظات')}</Label>
            <textarea
              id="termination_notes"
              className="input w-full min-h-[72px]"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            {t('إلغاء')}
          </Button>
          <Button type="button" className="bg-red-600 hover:bg-red-700" disabled={terminate.isPending} onClick={submit}>
            {terminate.isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
            {t('تأكيد إنهاء الخدمة')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
