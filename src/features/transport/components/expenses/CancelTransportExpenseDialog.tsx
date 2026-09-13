import { useEffect } from 'react'
import { Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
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
import { getValidationErrors } from '@/lib/axios'
import {
  cancelTransportExpenseSchema,
  type CancelTransportExpenseFormInput,
} from '../../schemas/transportExpense.schema'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import { useCancelTransportExpense } from '../../hooks/useTransportExpenses'
import { getTransportExpenseTypeLabel } from '../../constants/transportExpense.constants'
import { formatTransportDate, formatTransportMoney } from '../../utils/transportOrder.helpers'
import type { TransportExpense } from '../../types/transportExpense.type'
import { t } from '@/i18n/t'

interface CancelTransportExpenseDialogProps {
  tripId: number
  orderId?: number
  expense: TransportExpense | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CancelTransportExpenseDialog({
  tripId,
  orderId,
  expense,
  open,
  onOpenChange,
}: CancelTransportExpenseDialogProps) {
  const { mutate, isPending } = useCancelTransportExpense()
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<CancelTransportExpenseFormInput>({
    resolver: zodResolver(cancelTransportExpenseSchema),
    defaultValues: { notes: '' },
  })

  useEffect(() => {
    if (open) reset({ notes: '' })
  }, [open, reset])

  if (!expense) return null

  const onSubmit = (data: CancelTransportExpenseFormInput) => {
    mutate(
      {
        tripId,
        expenseId: expense.id,
        orderId,
        data: { notes: data.notes?.trim() || null },
      },
      {
        onSuccess: () => onOpenChange(false),
        onError: (error) => {
          const validationErrors = getValidationErrors(error)
          if (validationErrors) applyServerValidationErrors(validationErrors, setError)
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('إلغاء المصروف')}</DialogTitle>
          <DialogDescription className="text-start leading-relaxed">
            
            {t('الإلغاء يغلق المصروف مع الإبقاء عليه في السجل. لا يمكن اعتماد مصروف ملغي، ويختلف ذلك عن الحذف النهائي.')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 text-sm rounded-md border border-slate-100 bg-slate-50 p-3">
          <div className="flex justify-between gap-3">
            <span className="text-slate-500">{t('نوع المصروف:')}</span>
            <span className="font-medium">{getTransportExpenseTypeLabel(expense.expense_type)}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-slate-500">{t('المبلغ:')}</span>
            <span className="font-medium" dir="ltr">
              {formatTransportMoney(expense.amount, expense.currency_code)}
            </span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-slate-500">{t('التاريخ:')}</span>
            <span>{formatTransportDate(expense.expense_date)}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="expense-cancel-notes">{t('سبب الإلغاء (اختياري)')}</Label>
            <textarea
              id="expense-cancel-notes"
              className="input min-h-[80px]"
              placeholder={t('يُحفظ في ملاحظات المصروف...')}
              {...register('notes')}
            />
            {errors.notes && <p className="text-sm text-red-500">{errors.notes.message}</p>}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              
              {t('تراجع')}
            </Button>
            <Button type="submit" variant="secondary" disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
              
              {t('تأكيد الإلغاء')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
