import { DateInput } from '@/components/ui/date-input'
import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { getValidationErrors } from '@/lib/axios'
import {
  createTransportExpenseSchema,
  type CreateTransportExpenseFormInput,
} from '../../schemas/transportExpense.schema'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import {
  useCreateTransportExpense,
  useUpdateTransportExpense,
} from '../../hooks/useTransportExpenses'
import { TRANSPORT_EXPENSE_TYPE_SUGGESTIONS } from '../../constants/transportExpense.constants'
import type { TransportExpense } from '../../types/transportExpense.type'
import { t } from '@/i18n/t'

interface TransportExpenseFormDialogProps {
  mode: 'create' | 'edit'
  tripId: number
  orderId?: number
  expense?: TransportExpense | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

function toFormDefaults(expense?: TransportExpense | null): CreateTransportExpenseFormInput {
  const today = new Date().toISOString().slice(0, 10)
  if (!expense) {
    return {
      expense_type: '',
      amount: 0,
      currency_code: 'SAR',
      expense_date: today,
      notes: '',
    }
  }
  return {
    expense_type: expense.expense_type,
    amount: Number(expense.amount),
    currency_code: expense.currency_code ?? 'SAR',
    expense_date: expense.expense_date?.slice(0, 10) ?? today,
    notes: expense.notes ?? '',
  }
}

export function TransportExpenseFormDialog({
  mode,
  tripId,
  orderId,
  expense,
  open,
  onOpenChange,
}: TransportExpenseFormDialogProps) {
  const [formError, setFormError] = useState<string | null>(null)
  const { mutate: createExpense, isPending: isCreating } = useCreateTransportExpense()
  const { mutate: updateExpense, isPending: isUpdating } = useUpdateTransportExpense()
  const isPending = isCreating || isUpdating
  const datalistId = `expense-type-suggestions-${mode}`

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<CreateTransportExpenseFormInput>({
    resolver: zodResolver(createTransportExpenseSchema),
    defaultValues: toFormDefaults(expense),
  })

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      reset(toFormDefaults(expense))
      setFormError(null)
    }
    onOpenChange(nextOpen)
  }

  const onSubmit = (data: CreateTransportExpenseFormInput) => {
    const payload = {
      expense_type: data.expense_type.trim(),
      amount: data.amount,
      currency_code: data.currency_code || null,
      expense_date: data.expense_date,
      notes: data.notes?.trim() || null,
    }
    const onError = (error: unknown) => {
      const ve = getValidationErrors(error)
      if (ve) applyServerValidationErrors(ve, setError)
      else setFormError(t('فشل حفظ المصروف'))
    }

    if (mode === 'create') {
      createExpense(
        { tripId, orderId, data: payload },
        { onSuccess: () => handleOpenChange(false), onError }
      )
    } else if (expense) {
      updateExpense(
        { tripId, expenseId: expense.id, orderId, data: payload },
        { onSuccess: () => handleOpenChange(false), onError }
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{mode === 'create' ? t('إضافة مصروف') : t('تعديل مصروف قيد المراجعة')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {mode === 'create' && (
            <p className="text-xs text-slate-500">
              
              {t('يُحفظ المصروف الجديد بحالة قيد المراجعة تلقائياً. الإيصال اختياري ويمكن إرفاقه بعد الحفظ.')}
            </p>
          )}
          <div className="space-y-2">
            <Label htmlFor={`${datalistId}-input`}>{t('نوع المصروف')}</Label>
            <input
              id={`${datalistId}-input`}
              className="input"
              list={datalistId}
              placeholder={t('مثال: وقود، رسوم طريق...')}
              autoComplete="off"
              {...register('expense_type')}
            />
            <datalist id={datalistId}>
              {TRANSPORT_EXPENSE_TYPE_SUGGESTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(option.label)}
                </option>
              ))}
            </datalist>
            {errors.expense_type && (
              <p className="text-sm text-red-500">{errors.expense_type.message}</p>
            )}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{t('المبلغ')}</Label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="input"
                dir="ltr"
                {...register('amount', { valueAsNumber: true })}
              />
              {errors.amount && <p className="text-sm text-red-500">{errors.amount.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>{t('العملة')}</Label>
              <input className="input" dir="ltr" maxLength={3} {...register('currency_code')} />
              {errors.currency_code && (
                <p className="text-sm text-red-500">{errors.currency_code.message}</p>
              )}
            </div>
          </div>
          <div className="space-y-2">
            <Label>{t('تاريخ المصروف')}</Label>
            <DateInput type="date" className="input" {...register('expense_date')} />
            {errors.expense_date && (
              <p className="text-sm text-red-500">{errors.expense_date.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label>{t('ملاحظات')}</Label>
            <textarea className="input min-h-[80px]" {...register('notes')} />
          </div>
          {formError && <p className="text-sm text-red-500">{formError}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              
              {t('إغلاق')}
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
              
              {t('حفظ')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
