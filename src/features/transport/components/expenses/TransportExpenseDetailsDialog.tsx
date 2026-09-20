import { Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useTransportExpense } from '../../hooks/useTransportExpenses'
import { getTransportExpenseTypeLabel } from '../../constants/transportExpense.constants'
import {
  formatTransportDate,
  formatTransportDateTime,
  formatTransportMoney,
} from '../../utils/transportOrder.helpers'
import { isExpenseReadOnly } from '../../utils/transportExpense.helpers'
import { TransportExpenseStatusBadge } from './TransportExpenseStatusBadge'
import { TransportExpenseReceiptPanel } from './TransportExpenseReceiptPanel'
import type { TransportExpense } from '../../types/transportExpense.type'
import { t } from '@/i18n/t'

interface TransportExpenseDetailsDialogProps {
  tripId: number
  orderId?: number
  expense: TransportExpense | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 border-b border-slate-100 pb-2 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className="font-medium text-slate-800 text-end break-words">{value}</span>
    </div>
  )
}

export function TransportExpenseDetailsDialog({
  tripId,
  orderId,
  expense,
  open,
  onOpenChange,
}: TransportExpenseDetailsDialogProps) {
  const { data: freshExpense, isLoading, error } = useTransportExpense(
    tripId,
    expense?.id,
    open && expense != null
  )

  const record = freshExpense ?? expense
  const locked = record ? isExpenseReadOnly(record) : false

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('تفاصيل المصروف')}</DialogTitle>
        </DialogHeader>

        {isLoading && !record && (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
          </div>
        )}

        {error && !record && (
          <p className="text-sm text-red-500 py-4">{t('تعذر تحميل تفاصيل المصروف')}</p>
        )}

        {record && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-slate-500" dir="ltr">
                #{record.id}
              </span>
              <TransportExpenseStatusBadge status={record.status} />
            </div>

            {locked && (
              <p className="rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
                
                {t('هذا المصروف للعرض فقط بعد الاعتماد أو الإلغاء.')}
              </p>
            )}

            <div className="space-y-2">
              <DetailRow label={t('نوع المصروف')} value={getTransportExpenseTypeLabel(record.expense_type)} />
              <DetailRow
                label={t('المبلغ')}
                value={formatTransportMoney(record.amount)}
              />
              <DetailRow label={t('العملة')} value={record.currency_code || '—'} />
              <DetailRow label={t('تاريخ المصروف')} value={formatTransportDate(record.expense_date)} />
              <DetailRow label={t('ملاحظات')} value={record.notes?.trim() ? record.notes : '—'} />
              <DetailRow
                label={t('أنشئ بواسطة')}
                value={record.created_by_user?.name ?? record.submitted_by_user?.name ?? '—'}
              />
              {record.status === 'approved' && (
                <>
                  <DetailRow
                    label={t('اعتمد بواسطة')}
                    value={record.approved_by_user?.name ?? '—'}
                  />
                  <DetailRow
                    label={t('تاريخ الاعتماد')}
                    value={formatTransportDateTime(record.approved_at)}
                  />
                </>
              )}
              {record.status === 'cancelled' && (
                <>
                  <DetailRow
                    label={t('ألغى بواسطة')}
                    value={record.cancelled_by_user?.name ?? '—'}
                  />
                  <DetailRow
                    label={t('تاريخ الإلغاء')}
                    value={formatTransportDateTime(record.cancelled_at)}
                  />
                </>
              )}
            </div>

            <TransportExpenseReceiptPanel tripId={tripId} orderId={orderId} expense={record} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
