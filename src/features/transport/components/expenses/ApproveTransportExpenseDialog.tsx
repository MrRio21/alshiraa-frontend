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
import { useApproveTransportExpense } from '../../hooks/useTransportExpenses'
import { getTransportExpenseTypeLabel } from '../../constants/transportExpense.constants'
import { formatTransportDate, formatTransportMoney } from '../../utils/transportOrder.helpers'
import { TransportExpenseStatusBadge } from './TransportExpenseStatusBadge'
import type { TransportExpense } from '../../types/transportExpense.type'
import { t } from '@/i18n/t'

interface ApproveTransportExpenseDialogProps {
  tripId: number
  orderId?: number
  expense: TransportExpense | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ApproveTransportExpenseDialog({
  tripId,
  orderId,
  expense,
  open,
  onOpenChange,
}: ApproveTransportExpenseDialogProps) {
  const { mutate, isPending } = useApproveTransportExpense()

  if (!expense) return null

  const handleApprove = () => {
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
          <DialogTitle>{t('اعتماد المصروف')}</DialogTitle>
          <DialogDescription className="text-start leading-relaxed">
            
            {t('سيتم اعتماد المصروف ويصبح للعرض فقط. يدخل المبلغ في التكلفة التشغيلية وملخص أمر النقل.')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 text-sm">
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
            <span className="text-slate-500">{t('تاريخ المصروف:')}</span>
            <span>{formatTransportDate(expense.expense_date)}</span>
          </div>
          <div className="flex justify-between gap-3 items-center">
            <span className="text-slate-500">{t('الحالة الحالية:')}</span>
            <TransportExpenseStatusBadge status={expense.status} />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            
            {t('تراجع')}
          </Button>
          <Button type="button" onClick={handleApprove} disabled={isPending}>
            {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
            
            {t('تأكيد الاعتماد')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
