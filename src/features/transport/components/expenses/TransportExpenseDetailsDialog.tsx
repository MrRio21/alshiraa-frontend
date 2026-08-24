import { Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useTransportExpense } from '../../hooks/useTransportExpenses'
import {
  formatTransportDate,
  formatTransportDateTime,
  formatTransportMoney,
} from '../../utils/transportOrder.helpers'
import { TransportExpenseStatusBadge } from './TransportExpenseStatusBadge'
import type { TransportExpense } from '../../types/transportExpense.type'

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
      <span className="font-medium text-slate-800 text-left break-words">{value}</span>
    </div>
  )
}

export function TransportExpenseDetailsDialog({
  tripId,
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl" className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>تفاصيل المصروف</DialogTitle>
        </DialogHeader>

        {isLoading && !record && (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
          </div>
        )}

        {error && !record && (
          <p className="text-sm text-red-500 py-4">تعذر تحميل تفاصيل المصروف</p>
        )}

        {record && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-slate-500">#{record.id}</span>
              <TransportExpenseStatusBadge status={record.status} label={record.status_label} />
            </div>

            <div className="space-y-2">
              <DetailRow
                label="النوع"
                value={record.expense_type_label ?? record.expense_type}
              />
              <DetailRow
                label="المبلغ"
                value={formatTransportMoney(record.amount, record.currency_code)}
              />
              <DetailRow label="التاريخ" value={formatTransportDate(record.expense_date)} />
              <DetailRow label="ملاحظات" value={record.notes ?? '—'} />
              <DetailRow
                label="مقدّم بواسطة"
                value={record.submitted_by_user?.name ?? '—'}
              />
              {record.approved_by_user && (
                <DetailRow label="اعتمد بواسطة" value={record.approved_by_user.name} />
              )}
              {record.approved_at && (
                <DetailRow
                  label="تاريخ الاعتماد"
                  value={formatTransportDateTime(record.approved_at)}
                />
              )}
              <DetailRow label="آخر تحديث" value={formatTransportDateTime(record.updated_at)} />
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
