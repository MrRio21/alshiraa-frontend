import { DateInput } from '@/components/ui/date-input'
import { useState, type FormEvent } from 'react'
import { Loader2, Paperclip, Trash2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Label } from '@/components/ui/label'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { extractApiEntityId } from '@/lib/extractApiEntity'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import {
  CARRIER_PURCHASE_EXPENSE_TYPE,
  EXPENSE_RECEIPT_LIMITS_LABEL,
  INTERNAL_TRANSPORT_EXPENSE_TYPES,
  TRANSPORT_EXPENSE_PERMISSIONS,
} from '../../constants/transportExpense.constants'
import {
  useCreateTransportExpense,
  useTransportExpenses,
  useUploadTransportExpenseReceipt,
} from '../../hooks/useTransportExpenses'
import { isExternalMovement } from '../../utils/transportMovement.helpers'
import { validateExpenseReceiptFile } from '../../utils/expenseFileValidation'
import type { TransportTrip } from '../../types/transportTrip.type'
import { t } from '@/i18n/t'

interface TransportTripExpenseFormProps {
  trip: Pick<TransportTrip, 'id' | 'execution_mode' | 'execution_type'>
  orderId?: number
  currencyCode?: string | null
  enabled?: boolean
}

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10)
}

export function TransportTripExpenseForm({
  trip,
  orderId,
  currencyCode,
  enabled = true,
}: TransportTripExpenseFormProps) {
  const external = isExternalMovement(trip)
  const { data } = useTransportExpenses(
    trip.id,
    { per_page: 50, sort_by: 'created_at', sort_dir: 'desc' },
    enabled
  )
  const existing = getPaginatedItems(data)
  const externalBlocked =
    external && existing.some((expense) => expense.status !== 'cancelled')

  const { mutateAsync: createExpense, isPending: isCreating } = useCreateTransportExpense()
  const { mutateAsync: uploadReceipt, isPending: isUploading } = useUploadTransportExpenseReceipt()

  const [expenseType, setExpenseType] = useState(external ? CARRIER_PURCHASE_EXPENSE_TYPE : '')
  const [amount, setAmount] = useState('')
  const [expenseDate, setExpenseDate] = useState(todayIsoDate)
  const [notes, setNotes] = useState('')
  const [receipt, setReceipt] = useState<File | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const busy = isCreating || isUploading

  const resetForm = () => {
    setExpenseType(external ? CARRIER_PURCHASE_EXPENSE_TYPE : '')
    setAmount('')
    setExpenseDate(todayIsoDate())
    setNotes('')
    setReceipt(null)
    setFormError(null)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const type = external ? CARRIER_PURCHASE_EXPENSE_TYPE : expenseType.trim()
    const parsedAmount = Number(amount)
    if (!type) {
      setFormError(t('نوع المصروف مطلوب'))
      return
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount < 0.01) {
      setFormError(t('أدخل مبلغ مصروف أكبر من صفر'))
      return
    }
    if (!expenseDate) {
      setFormError(t('تاريخ المصروف مطلوب'))
      return
    }
    if (receipt) {
      const fileError = validateExpenseReceiptFile(receipt)
      if (!fileError.valid) {
        setFormError(fileError.message ?? t('ملف غير صالح'))
        return
      }
    }

    setFormError(null)
    try {
      const created = await createExpense({
        tripId: trip.id,
        orderId,
        data: {
          expense_type: type,
          amount: parsedAmount,
          currency_code: currencyCode?.trim() || 'SAR',
          expense_date: expenseDate,
          notes: notes.trim() || null,
        },
      })
      if (receipt) {
        await uploadReceipt({
          tripId: trip.id,
          expenseId: extractApiEntityId(created),
          orderId,
          file: receipt,
        })
      }
      resetForm()
    } catch (error) {
      const fields = getValidationErrors(error)
      const firstField = fields ? Object.values(fields).flat()[0] : undefined
      setFormError(firstField ?? getErrorMessage(error, t('فشل إنشاء المصروف')))
    }
  }

  if (external) {
    return (
      <p
        className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-600"
        data-testid="trip-expense-form-blocked"
      >
        {externalBlocked
          ? t('الرحلة الخارجية تقبل مصروف تكلفة ناقل واحد. يمكنك إرفاق الفاتورة من سجل المصروف.')
          : t('تكلفة رحلة الناقل الخارجي تأتي من عقد الناقل، وتُسجَّل في فاتورة مشتريات من الحسابات.')}
      </p>
    )
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className="space-y-3 rounded-xl border border-slate-200 bg-white p-4"
      data-testid="trip-expense-form"
    >
      <div>
        <h3 className="text-sm font-semibold text-slate-800">{t('إضافة مصروف')}</h3>
        <p className="mt-0.5 text-[11px] text-slate-400">
          {external
            ? t('تُحفظ تكلفة الناقل كمصروف على هذه الرحلة، ويمكن إرفاق الفاتورة.')
            : t('يسجَّل المصروف على هذه الرحلة بعد الحفظ.')}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-xs text-slate-600">{t('نوع المصروف')}</Label>
          {external ? (
            <input
              className="input py-2 text-sm"
              value={t('تكلفة الناقل')}
              readOnly
              data-testid="trip-expense-type"
            />
          ) : (
            <select
              className="input py-2 text-sm"
              value={expenseType}
              onChange={(event) => setExpenseType(event.target.value)}
              data-testid="trip-expense-type"
            >
              <option value="">{t('— اختر —')}</option>
              {INTERNAL_TRANSPORT_EXPENSE_TYPES.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(option.label)}
                </option>
              ))}
            </select>
          )}
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-slate-600">
            {external ? t('تكلفة الناقل') : t('المبلغ')}
          </Label>
          <input
            type="number"
            min="0"
            step="0.01"
            dir="ltr"
            className="input py-2 text-sm"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            data-testid="trip-expense-amount"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-slate-600">{t('تاريخ المصروف')}</Label>
          <DateInput
            type="date"
            className="input py-2 text-sm"
            dir="ltr"
            value={expenseDate}
            onChange={(event) => setExpenseDate(event.target.value)}
            data-testid="trip-expense-date"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-slate-600">{t('فاتورة / إيصال')}</Label>
          <div className="flex items-center gap-1.5">
            <label className="btn-secondary min-w-0 flex-1 cursor-pointer justify-center px-2 py-2 text-xs">
              <Paperclip className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{receipt?.name || t('إرفاق')}</span>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                className="sr-only"
                data-testid="trip-expense-receipt"
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null
                  event.target.value = ''
                  if (!file) {
                    setReceipt(null)
                    return
                  }
                  const validation = validateExpenseReceiptFile(file)
                  if (!validation.valid) {
                    setFormError(validation.message ?? t('ملف غير صالح'))
                    setReceipt(null)
                    return
                  }
                  setFormError(null)
                  setReceipt(file)
                }}
              />
            </label>
            {receipt ? (
              <button
                type="button"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-50 hover:text-red-600"
                aria-label={t('إزالة الملف')}
                onClick={() => setReceipt(null)}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            ) : null}
          </div>
          <p className="text-[11px] text-slate-400">{EXPENSE_RECEIPT_LIMITS_LABEL}</p>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs text-slate-600">{t('ملاحظات')}</Label>
        <textarea
          className="input min-h-[72px] py-2 text-sm"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          data-testid="trip-expense-notes"
        />
      </div>

      {formError ? (
        <p className="text-sm text-red-600" data-testid="trip-expense-form-error">
          {formError}
        </p>
      ) : null}

      <button type="submit" className="btn-primary" disabled={busy} data-testid="trip-expense-submit">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {t('حفظ المصروف')}
      </button>
    </form>
  )
}

export function TransportTripExpenseFormGate(props: TransportTripExpenseFormProps) {
  return (
    <Can permission={TRANSPORT_EXPENSE_PERMISSIONS.store}>
      <TransportTripExpenseForm {...props} />
    </Can>
  )
}
