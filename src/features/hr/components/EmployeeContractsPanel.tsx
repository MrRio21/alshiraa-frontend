import { formatDate } from '@/lib/formatDate'
import { useState } from 'react'
import { toast } from 'sonner'
import { Eye, FileSignature, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getValidationErrors } from '@/lib/axios'
import { downloadAuthorizedFile, openBlobInNewTab } from '@/lib/authorizedDownload'
import { useAuthStore } from '@/store/authStore'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FormSectionCard } from '@/features/transport/components/shared/FormSectionCard'
import { employeeContractService } from '../api/hrServices'
import { useDeleteEmployeeContract, useEmployeeContracts, useSaveEmployeeContract } from '../hooks/useEmployeeContracts'
import { formatSalary } from '../utils/hrEnums'
import type { ContractState, Employee, EmployeeContract } from '../types/hr.types'
import { t } from '@/i18n/t'

const STATE_LABEL: Record<ContractState, string> = { active: 'ساري', upcoming: 'لم يبدأ', ended: 'منتهي' }
const STATE_CLASS: Record<ContractState, string> = {
  active: 'bg-[#2E9B6A]/[0.08] text-[#22774F] ring-[#2E9B6A]/15',
  upcoming: 'bg-sky-50 text-sky-700 ring-sky-200',
  ended: 'bg-slate-100 text-slate-600 ring-slate-200',
}

export function ContractStatePill({ state }: { state: ContractState }) {
  return (
    <span className={cn('inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11.5px] font-medium ring-1 ring-inset', STATE_CLASS[state])}>
      {t(STATE_LABEL[state])}
    </span>
  )
}

type DialogState = { mode: 'create' } | { mode: 'edit'; contract: EmployeeContract } | null

/**
 * Employment contracts on the employee's page. The contract in force during a
 * month gives that month's basic salary; drivers paid by trip allowance only need none.
 */
export function EmployeeContractsPanel({ employee }: { employee: Employee }) {
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const allowed = hasPermission('employee-contracts.index')
  const { data: contracts, isLoading } = useEmployeeContracts(employee.id, allowed)
  const remove = useDeleteEmployeeContract(employee.id)
  const [dialog, setDialog] = useState<DialogState>(null)

  if (!allowed) return null

  const openFile = async (contract: EmployeeContract) => {
    try {
      openBlobInNewTab(await downloadAuthorizedFile(employeeContractService.filePath(employee.id, contract.id)))
    } catch {
      toast.error(t('تعذر فتح ملف العقد'))
    }
  }

  return (
    <FormSectionCard icon={<FileSignature className="h-5 w-5" />} title={t('العقود')}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          {t('المرتب الحالي')}:{' '}
          <span className="font-semibold text-slate-800" data-testid="current-salary">
            {employee.basic_salary ? formatSalary(employee.basic_salary, employee.currency_code) : t('لا يوجد عقد ساري')}
          </span>
        </p>
        {hasPermission('employee-contracts.store') && (
          <Button type="button" variant="outline" onClick={() => setDialog({ mode: 'create' })}>
            <Plus className="h-4 w-4 ms-2" />
            {t('إضافة عقد')}
          </Button>
        )}
      </div>

      <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
        {isLoading ? (
          <div className="flex justify-center p-6">
            <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          </div>
        ) : !contracts?.length ? (
          <p className="p-6 text-center text-sm text-slate-400">{t('لا توجد عقود')}</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-3 py-2 text-start font-medium">{t('رقم العقد')}</th>
                <th className="px-3 py-2 text-start font-medium">{t('من')}</th>
                <th className="px-3 py-2 text-start font-medium">{t('إلى')}</th>
                <th className="px-3 py-2 text-start font-medium">{t('المرتب الأساسي')}</th>
                <th className="px-3 py-2 text-start font-medium">{t('الحالة')}</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {contracts.map((contract) => (
                <tr key={contract.id} data-testid={`contract-${contract.id}`}>
                  <td className="px-3 py-2">{contract.contract_number ?? '—'}</td>
                  <td className="px-3 py-2" dir="ltr">{formatDate(contract.start_date)}</td>
                  <td className="px-3 py-2">{contract.end_date ? <span dir="ltr">{formatDate(contract.end_date)}</span> : t('غير محدد المدة')}</td>
                  <td className="px-3 py-2">{formatSalary(contract.basic_salary, employee.currency_code)}</td>
                  <td className="px-3 py-2"><ContractStatePill state={contract.state} /></td>
                  <td className="px-3 py-2">
                    <div className="flex items-center justify-end gap-1">
                      {contract.has_file && (
                        <Button type="button" variant="ghost" size="sm" title={t('ملف العقد')} aria-label={t('ملف العقد')} onClick={() => openFile(contract)}>
                          <Eye className="h-4 w-4" />
                        </Button>
                      )}
                      {hasPermission('employee-contracts.update') && (
                        <Button type="button" variant="ghost" size="sm" title={t('تعديل')} aria-label={t('تعديل العقد')} onClick={() => setDialog({ mode: 'edit', contract })}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                      )}
                      {hasPermission('employee-contracts.destroy') && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:bg-red-50"
                          title={t('حذف')}
                          aria-label={t('حذف العقد')}
                          disabled={remove.isPending}
                          onClick={() => {
                            if (confirm(t('حذف هذا العقد؟'))) remove.mutate(contract.id)
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {dialog && <ContractDialog employee={employee} state={dialog} onClose={() => setDialog(null)} />}
    </FormSectionCard>
  )
}

function ContractDialog({ employee, state, onClose }: { employee: Employee; state: NonNullable<DialogState>; onClose: () => void }) {
  const editing = state.mode === 'edit' ? state.contract : null
  const save = useSaveEmployeeContract(employee.id)
  const [values, setValues] = useState({
    contract_number: editing?.contract_number ?? '',
    start_date: editing?.start_date ?? '',
    end_date: editing?.end_date ?? '',
    basic_salary: editing?.basic_salary ?? '',
    notes: editing?.notes ?? '',
  })
  const [file, setFile] = useState<File | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = (key: keyof typeof values) => (e: { target: { value: string } }) => setValues((v) => ({ ...v, [key]: e.target.value }))

  const submit = () => {
    const next: Record<string, string> = {}
    if (!values.start_date) next.start_date = t('هذا الحقل مطلوب')
    if (!(Number(values.basic_salary) > 0)) next.basic_salary = t('أدخل المرتب الأساسي')
    if (values.end_date && values.start_date && values.end_date < values.start_date) next.end_date = t('تاريخ النهاية قبل تاريخ البداية')
    setErrors(next)
    if (Object.keys(next).length > 0) return

    save.mutate(
      {
        contractId: editing?.id,
        data: {
          contract_number: values.contract_number.trim() || null,
          start_date: values.start_date,
          end_date: values.end_date || null,
          basic_salary: values.basic_salary,
          notes: values.notes.trim() || null,
          file,
        },
      },
      {
        onSuccess: onClose,
        onError: (error) => {
          const v = getValidationErrors(error)
          if (v) setErrors(Object.fromEntries(Object.entries(v).map(([k, m]) => [k, m[0] ?? ''])))
        },
      }
    )
  }

  const error = (key: string) => (errors[key] ? <p className="text-xs text-red-600">{errors[key]}</p> : null)

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? t('تعديل العقد') : t('إضافة عقد')}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="contract_start">{t('تاريخ بداية العقد')}</Label>
            <Input id="contract_start" type="date" value={values.start_date} onChange={set('start_date')} />
            {error('start_date')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contract_end">{t('تاريخ نهاية العقد')}</Label>
            <Input id="contract_end" type="date" value={values.end_date} onChange={set('end_date')} />
            <p className="text-[11.5px] text-slate-400">{t('اتركه فارغاً لعقد غير محدد المدة')}</p>
            {error('end_date')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contract_salary">{t('المرتب الأساسي (ريال)')}</Label>
            <Input id="contract_salary" type="number" step="0.01" min="0" dir="ltr" value={values.basic_salary} onChange={set('basic_salary')} />
            {error('basic_salary')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contract_number">{t('رقم العقد')}</Label>
            <Input id="contract_number" value={values.contract_number} onChange={set('contract_number')} maxLength={100} />
            {error('contract_number')}
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="contract_file">{editing?.has_file ? t('استبدال ملف العقد') : t('ملف العقد (اختياري)')}</Label>
            <input
              id="contract_file"
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-slate-600 file:me-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200"
            />
            {error('file')}
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="contract_notes">{t('ملاحظات')}</Label>
            <textarea id="contract_notes" className="input w-full min-h-[64px]" value={values.notes} onChange={set('notes')} />
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            {t('إلغاء')}
          </Button>
          <Button type="button" disabled={save.isPending} onClick={submit}>
            {save.isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
            {t('حفظ')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
