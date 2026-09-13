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
import { useDeleteTransportExpense } from '../../hooks/useTransportExpenses'
import { getTransportExpenseTypeLabel } from '../../constants/transportExpense.constants'
import { formatTransportDate, formatTransportMoney } from '../../utils/transportOrder.helpers'
import type { TransportExpense } from '../../types/transportExpense.type'
import { t } from '@/i18n/t'

interface DeleteTransportExpenseDialogProps {
  tripId: number
  orderId?: number
  expense: TransportExpense | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function DeleteTransportExpenseDialog({
  tripId,
  orderId,
  expense,
  open,
  onOpenChange,
}: DeleteTransportExpenseDialogProps) {
  const { mutate, isPending } = useDeleteTransportExpense()

  if (!expense) return null

  const handleDelete = () => {
    mutate(
      { tripId, expenseId: expense.id, orderId },
      {
        onSuccess: () => onOpenChange(false),
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('حذف المصروف')}</DialogTitle>
          <DialogDescription className="text-start leading-relaxed">
            
            {t('سيُحذف المصروف نهائياً ولا يمكن استرجاعه. الحذف مخصص للمصروف قيد المراجعة فقط، ويختلف عن الإلغاء الذي يحتفظ بالسجل.')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 text-sm rounded-md border border-red-100 bg-red-50 p-3">
          <div className="flex justify-between gap-3">
            <span className="text-red-700">{t('نوع المصروف:')}</span>
            <span className="font-medium text-red-900">
              {getTransportExpenseTypeLabel(expense.expense_type)}
            </span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-red-700">{t('المبلغ:')}</span>
            <span className="font-medium text-red-900" dir="ltr">
              {formatTransportMoney(expense.amount, expense.currency_code)}
            </span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-red-700">{t('التاريخ:')}</span>
            <span className="text-red-900">{formatTransportDate(expense.expense_date)}</span>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            
            {t('تراجع')}
          </Button>
          <Button type="button" variant="destructive" onClick={handleDelete} disabled={isPending}>
            {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
            
            {t('حذف نهائي')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
