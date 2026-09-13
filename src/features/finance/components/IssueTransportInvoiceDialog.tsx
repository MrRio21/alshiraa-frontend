import { useState } from 'react'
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
import { Label } from '@/components/ui/label'
import { useIssueTransportInvoice } from '../hooks/useIssueTransportInvoice'
import type { TransportOrder } from '@/features/transport/types/transportOrder.type'
import { t } from '@/i18n/t'

interface Props {
  order: TransportOrder | null
  clientLabel: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onIssued?: () => void
}

function todayIsoDate(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function IssueTransportInvoiceDialog({
  order,
  clientLabel,
  open,
  onOpenChange,
  onIssued,
}: Props) {
  const [issueDate, setIssueDate] = useState(todayIsoDate)
  const [notes, setNotes] = useState('')
  const { mutate, isPending } = useIssueTransportInvoice()

  const close = () => {
    if (isPending) return
    onOpenChange(false)
  }

  const confirm = () => {
    if (!order) return
    mutate(
      {
        transportOrderId: order.id,
        payload: {
          issue_date: issueDate || undefined,
          notes: notes.trim() || undefined,
        },
      },
      {
        onSuccess: () => {
          onOpenChange(false)
          onIssued?.()
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('تأكيد إصدار فاتورة النقل؟')}</DialogTitle>
          <DialogDescription>
            
            {t('هذا إجراء مالي. المبلغ والقيم المحاسبية يحددها النظام عند الإصدار، وليست محسوبة من الواجهة.')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1 text-sm">
          <div className="rounded-md border border-slate-100 bg-slate-50 px-3 py-2 space-y-1">
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">{t('أمر النقل')}</span>
              <span className="font-mono font-medium" dir="ltr">
                {order?.order_number ?? '—'}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">{t('العميل')}</span>
              <span className="font-medium text-slate-800">{clientLabel || '—'}</span>
            </div>
          </div>

          <div>
            <Label htmlFor="transport-invoice-issue-date">{t('تاريخ الإصدار')}</Label>
            <input
              id="transport-invoice-issue-date"
              type="date"
              className="input mt-1 w-full"
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="transport-invoice-notes">{t('ملاحظات')}</Label>
            <textarea
              id="transport-invoice-notes"
              className="input mt-1 min-h-[80px] w-full"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('اختياري — يُرسل كما هو إلى النظام')}
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" disabled={isPending} onClick={close}>
            
            {t('إلغاء')}
          </Button>
          <Button
            type="button"
            className="btn-primary"
            disabled={isPending || !order}
            onClick={confirm}
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            
            {t('تأكيد الإصدار')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
