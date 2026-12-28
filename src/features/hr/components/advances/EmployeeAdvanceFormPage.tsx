import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, Loader2, RotateCcw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { SearchableOptionSelect } from '@/components/shared/SearchableOptionSelect'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import { fieldErrors } from '@/features/accounting/components/expenses/expenseFormUtils'
import { t } from '@/i18n/t'
import {
  useAdvanceEmployeeOptions,
  useCreateEmployeeAdvance,
  useEmployeeAdvance,
  useEmployeeAdvanceDebt,
  useUpdateEmployeeAdvance,
} from '../../hooks/useEmployeeAdvances'
import { ADVANCE_STATUS_LABELS, addMonths, splitInstallments } from '../../utils/advanceInstallments'
import type { EmployeeAdvance, EmployeeAdvanceInput } from '../../types/employeeAdvance.types'

const LIST = '/hr/advances'

function thisMonth(): string {
  return new Date().toISOString().slice(0, 7)
}

function nextMonth(): string {
  return addMonths(thisMonth(), 1)
}

/** New or edit (while pending): the employee, his debt, the amount and whole installments. */
export function EmployeeAdvanceFormPage() {
  const { id } = useParams()
  const editId = id ? Number(id) : null
  const { data: advance, isLoading } = useEmployeeAdvance(editId ?? undefined)

  if (editId) {
    if (isLoading || !advance) {
      return <Loader2 className="mx-auto mt-16 h-6 w-6 animate-spin text-slate-400" />
    }
    if (advance.status !== 'pending') {
      return (
        <div className="p-8 text-center text-slate-500">
          {t('طلب السلفة')} {advance.number} {t(ADVANCE_STATUS_LABELS[advance.status])} — {t('لا يمكن تعديله.')}
        </div>
      )
    }
    return <AdvanceForm key={advance.id} advance={advance} />
  }

  return <AdvanceForm advance={null} />
}

function AdvanceForm({ advance }: { advance: EmployeeAdvance | null }) {
  const navigate = useNavigate()
  const create = useCreateEmployeeAdvance()
  const update = useUpdateEmployeeAdvance()
  const saving = create.isPending || update.isPending

  const [employeeId, setEmployeeId] = useState<number | null>(advance?.employee_id ?? null)
  const [amount, setAmount] = useState(advance ? String(Math.round(Number(advance.amount))) : '')
  const [count, setCount] = useState(advance ? String(advance.installments_count) : '1')
  const [startMonth, setStartMonth] = useState(advance?.start_month ?? nextMonth())
  const [requestDate, setRequestDate] = useState(advance?.request_date ?? new Date().toISOString().slice(0, 10))
  const [reason, setReason] = useState(advance?.reason ?? '')
  // Typed installments; null = the even split of the amount.
  const [custom, setCustom] = useState<string[] | null>(() =>
    advance?.installments ? advance.installments.map((row) => String(Math.round(Number(row.amount)))) : null
  )
  const [errors, setErrors] = useState<Record<string, string>>({})

  const { data: employeeOptions = [], isLoading: loadingEmployees } = useAdvanceEmployeeOptions(advance === null)
  const { data: debt } = useEmployeeAdvanceDebt(employeeId, advance?.id ?? null)

  const amountValue = Number(amount)
  const countValue = Number(count)
  const split = splitInstallments(amountValue, countValue)
  const rows = custom ?? split.map(String)
  const sum = rows.reduce((total, value) => total + (Number(value) || 0), 0)
  const mismatch = custom !== null && sum !== amountValue

  const changeCount = (value: string) => {
    setCount(value)
    setCustom(null)
  }
  const changeAmount = (value: string) => {
    setAmount(value)
    setCustom(null)
  }
  const editRow = (index: number, value: string) => {
    const next = [...rows]
    next[index] = value
    setCustom(next)
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const missing: Record<string, string> = {}
    if (!advance && !employeeId) missing.employee_id = t('اختر الموظف')
    if (!Number.isInteger(amountValue) || amountValue < 1) missing.amount = t('المبلغ رقم صحيح بدون كسور')
    if (!Number.isInteger(countValue) || countValue < 1) missing.installments_count = t('أدخل عدد الأقساط')
    else if (split.length === 0) missing.installments_count = t('عدد الأقساط أكبر من مبلغ السلفة')
    if (rows.some((value) => !Number.isInteger(Number(value)) || Number(value) < 1)) missing.installments = t('كل قسط رقم صحيح أكبر من صفر')
    else if (mismatch) missing.installments = t('مجموع الأقساط لازم يساوي مبلغ السلفة')
    if (Object.keys(missing).length) {
      setErrors(missing)
      return
    }

    const data: EmployeeAdvanceInput = {
      amount: amountValue,
      installments_count: countValue,
      installments: custom ? custom.map(Number) : undefined,
      start_month: startMonth,
      request_date: requestDate,
      reason: reason.trim() || null,
    }
    const onError = (error: unknown) => setErrors(fieldErrors(error))
    if (advance) {
      update.mutate({ id: advance.id, data }, { onSuccess: () => navigate(LIST), onError })
    } else {
      create.mutate({ ...data, employee_id: employeeId as number }, { onSuccess: () => navigate(LIST), onError })
    }
  }

  const error = (field: string) => (errors[field] ? <p className="text-sm text-red-500">{errors[field]}</p> : null)

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-slide-up">
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
          <Link to={LIST} className="transition-colors hover:text-navy-700">{t('طلبات السلف')}</Link>
          <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
          <span>{advance ? t('تعديل') : t('طلب جديد')}</span>
        </div>
        <h1 className="text-xl font-bold text-slate-800">{advance ? `${t('تعديل')} ${advance.number}` : t('طلب سلفة')}</h1>
        <p className="text-sm text-slate-500">{t('الطلب بيوصل للحسابات على طول، والحسابات بتصرفه بنفس المبلغ.')}</p>
      </div>

      <form onSubmit={submit} className="space-y-5 rounded-xl border border-slate-200 bg-white p-5" data-testid="advance-form">
        <div className="space-y-2">
          <Label htmlFor="adv-employee">{t('الموظف')} <span className="text-red-500">*</span></Label>
          {advance ? (
            <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800">
              {[advance.employee?.employee_number, advance.employee?.name].filter(Boolean).join(' — ')}
            </p>
          ) : (
            <SearchableOptionSelect
              id="adv-employee"
              options={employeeOptions}
              isLoading={loadingEmployees}
              value={employeeId}
              onChange={setEmployeeId}
              placeholder={t('— اختر الموظف —')}
              searchPlaceholder={t('ابحث بالاسم أو الرقم الوظيفي...')}
            />
          )}
          {error('employee_id')}
        </div>

        {debt ? (
          <div className="rounded-lg border border-slate-200 p-3" data-testid="advance-debt">
            <p className="mb-2 text-sm font-semibold text-slate-700">{t('مديونية الموظف')}</p>
            <div className="grid grid-cols-3 gap-2 text-sm">
              <div>
                <p className="text-xs text-slate-500">{t('متبقي من سلف مصروفة')}</p>
                <p dir="ltr" className="font-mono font-semibold text-amber-700">{formatMoney(debt.paid_remaining)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">{t('طلبات مستنية الصرف')}</p>
                <p dir="ltr" className="font-mono font-semibold text-slate-700">{formatMoney(debt.pending_total)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">{t('الإجمالي')}</p>
                <p dir="ltr" className={cn('font-mono font-bold', Number(debt.total) > 0 ? 'text-red-600' : 'text-slate-800')}>{formatMoney(debt.total)}</p>
              </div>
            </div>
            {debt.advances.length > 0 ? (
              <ul className="mt-2 space-y-1 border-t border-slate-100 pt-2 text-xs text-slate-600">
                {debt.advances.map((row) => (
                  <li key={row.id} className="flex justify-between gap-2">
                    <span><span dir="ltr" className="font-mono">{row.number}</span> — {t(ADVANCE_STATUS_LABELS[row.status])}</span>
                    <span>{t('المتبقي')} <span dir="ltr" className="font-mono">{formatMoney(row.remaining)}</span>{row.status === 'paid' ? ` · ${row.installments_left} ${t('قسط')}` : ''}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-xs text-slate-500">{t('لا توجد مديونية على الموظف.')}</p>
            )}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="adv-amount">{t('مبلغ السلفة')} <span className="text-red-500">*</span></Label>
            <NumberInput id="adv-amount" value={amount} onValueChange={changeAmount} allowDecimal={false} unit={t('ر.س')} className="pr-12" />
            {error('amount')}
          </div>
          <div className="space-y-2">
            <Label htmlFor="adv-count">{t('عدد الأقساط')} <span className="text-red-500">*</span></Label>
            <NumberInput id="adv-count" value={count} onValueChange={changeCount} allowDecimal={false} />
            {error('installments_count')}
          </div>
          <div className="space-y-2">
            <Label htmlFor="adv-start">{t('أول قسط في شهر')} <span className="text-red-500">*</span></Label>
            <Input id="adv-start" type="month" value={startMonth} onChange={(event) => setStartMonth(event.target.value)} />
            {error('start_month')}
          </div>
        </div>

        {rows.length > 0 ? (
          <div className="space-y-2" data-testid="advance-installments">
            <div className="flex items-center justify-between">
              <Label>{t('الأقساط')}</Label>
              {custom ? (
                <button type="button" className="inline-flex items-center gap-1 text-xs text-sky-700 hover:underline" onClick={() => setCustom(null)}>
                  <RotateCcw className="h-3 w-3" />
                  {t('إعادة التقسيم بالتساوي')}
                </button>
              ) : null}
            </div>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              {rows.map((value, index) => (
                <div key={index} className="space-y-1">
                  <p className="text-xs text-slate-500" dir="ltr">{addMonths(startMonth, index)}</p>
                  <NumberInput aria-label={`${t('قسط')} ${index + 1}`} value={value} onValueChange={(next) => editRow(index, next)} allowDecimal={false} />
                </div>
              ))}
            </div>
            <p className={cn('text-xs', mismatch ? 'text-red-600' : 'text-slate-500')}>
              {t('المجموع')} <span dir="ltr" className="font-mono">{sum}</span> / <span dir="ltr" className="font-mono">{amountValue || 0}</span>
            </p>
            {error('installments')}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="adv-date">{t('تاريخ الطلب')}</Label>
            <Input id="adv-date" type="date" value={requestDate} onChange={(event) => setRequestDate(event.target.value)} />
            {error('request_date')}
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="adv-reason">{t('السبب')}</Label>
            <Input id="adv-reason" value={reason} onChange={(event) => setReason(event.target.value)} />
            {error('reason')}
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => navigate(LIST)}>{t('إلغاء')}</Button>
          <Button type="submit" disabled={saving}>
            {saving ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : null}
            {advance ? t('حفظ التعديلات') : t('إرسال للحسابات')}
          </Button>
        </div>
      </form>
    </div>
  )
}
