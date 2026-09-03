import { useEffect, useState } from 'react'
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
import { todayIsoDate } from '../constants/finance.constants'
import {
  useIssueClearanceInvoice,
  useIssueYardInvoice,
} from '../hooks/useIssueClientInvoice'

interface Props {
  kind: 'clearance' | 'yard'
  shipmentId?: number
  yardExitId?: number
  contextLabel: string
  clientLabel?: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onIssued?: () => void
}

export function IssueClientInvoiceDialog({
  kind,
  shipmentId,
  yardExitId,
  contextLabel,
  clientLabel,
  open,
  onOpenChange,
  onIssued,
}: Props) {
  const [issueDate, setIssueDate] = useState(todayIsoDate)
  const [dueDate, setDueDate] = useState('')
  const [applyAdvances, setApplyAdvances] = useState(true)
  const [notes, setNotes] = useState('')
  const clearance = useIssueClearanceInvoice()
  const yard = useIssueYardInvoice()
  const isPending = kind === 'clearance' ? clearance.isPending : yard.isPending

  useEffect(() => {
    if (!open) {
      setIssueDate(todayIsoDate())
      setDueDate('')
      setApplyAdvances(true)
      setNotes('')
    }
  }, [open])

  const close = () => {
    if (isPending) return
    onOpenChange(false)
  }

  const confirm = () => {
    const payload = {
      issue_date: issueDate || undefined,
      due_date: dueDate || undefined,
      apply_advances: applyAdvances,
      notes: notes.trim() || undefined,
    }
    const onSuccess = () => {
      onOpenChange(false)
      onIssued?.()
    }

    if (kind === 'clearance') {
      if (!shipmentId) return
      clearance.mutate({ shipmentId, payload }, { onSuccess })
      return
    }
    if (!yardExitId) return
    yard.mutate({ yardExitId, payload }, { onSuccess })
  }

  const title = kind === 'clearance' ? 'تأكيد إصدار فاتورة التخليص؟' : 'تأكيد إصدار فاتورة الساحة؟'
  const canSubmit = kind === 'clearance' ? Boolean(shipmentId) : Boolean(yardExitId)

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            هذا إجراء مالي. بنود الفاتورة والضريبة يحددها النظام عند الإصدار، وليست محسوبة من الواجهة.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1 text-sm">
          <div className="space-y-1 rounded-md border border-slate-100 bg-slate-50 px-3 py-2">
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">{kind === 'clearance' ? 'الشحنة' : 'سجل الخروج'}</span>
              <span className="font-medium" dir="ltr">
                {contextLabel || '—'}
              </span>
            </div>
            {clientLabel ? (
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">العميل</span>
                <span className="font-medium text-slate-800">{clientLabel}</span>
              </div>
            ) : null}
          </div>

          <div>
            <Label htmlFor="issue-invoice-date">تاريخ الإصدار</Label>
            <input
              id="issue-invoice-date"
              type="date"
              className="input mt-1 w-full"
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="issue-invoice-due">تاريخ الاستحقاق</Label>
            <input
              id="issue-invoice-due"
              type="date"
              className="input mt-1 w-full"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={applyAdvances}
              onChange={(e) => setApplyAdvances(e.target.checked)}
            />
            تطبيق الدفعات المقدمة المتاحة
          </label>

          <div>
            <Label htmlFor="issue-invoice-notes">ملاحظات</Label>
            <textarea
              id="issue-invoice-notes"
              className="input mt-1 min-h-[80px] w-full"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="اختياري — يُرسل كما هو إلى النظام"
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" disabled={isPending} onClick={close}>
            إلغاء
          </Button>
          <Button
            type="button"
            className="btn-primary"
            disabled={isPending || !canSubmit}
            onClick={confirm}
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            تأكيد الإصدار
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
