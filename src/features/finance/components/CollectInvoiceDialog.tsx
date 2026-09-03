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
import { CASH_BANK_LABELS, todayIsoDate } from '../constants/finance.constants'
import { useCollectClientInvoice } from '../hooks/useIssueClientInvoice'
import { formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import type { ClientInvoice } from '../types/clientInvoice.type'

interface Props {
  invoice: ClientInvoice | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onCollected?: () => void
}

export function CollectInvoiceDialog({ invoice, open, onOpenChange, onCollected }: Props) {
  const [receivedIn, setReceivedIn] = useState<'cash' | 'bank'>('bank')
  const [amount, setAmount] = useState('')
  const [paidAt, setPaidAt] = useState(todayIsoDate)
  const [notes, setNotes] = useState('')
  const { mutate, isPending } = useCollectClientInvoice()

  useEffect(() => {
    if (!open) {
      setReceivedIn('bank')
      setAmount('')
      setPaidAt(todayIsoDate())
      setNotes('')
    }
  }, [open])

  const close = () => {
    if (isPending) return
    onOpenChange(false)
  }

  const confirm = () => {
    if (!invoice) return
    const numericAmount = amount.trim() === '' ? undefined : Number(amount)
    mutate(
      {
        id: invoice.id,
        payload: {
          received_in: receivedIn,
          amount: numericAmount && Number.isFinite(numericAmount) ? numericAmount : undefined,
          paid_at: paidAt || undefined,
          notes: notes.trim() || undefined,
        },
      },
      {
        onSuccess: () => {
          onOpenChange(false)
          onCollected?.()
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle>تحصيل الفاتورة</DialogTitle>
          <DialogDescription>
            التحصيل يقيّده النظام في الصندوق أو البنك. اترك المبلغ فارغاً لتحصيل المتبقي كاملاً.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1 text-sm">
          <div className="space-y-1 rounded-md border border-slate-100 bg-slate-50 px-3 py-2">
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">رقم الفاتورة</span>
              <span className="font-mono font-medium" dir="ltr">
                {invoice?.invoice_number ?? '—'}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">المتبقي</span>
              <span className="font-medium">
                {formatInvoiceMoney(invoice?.remaining_amount, invoice?.currency_code)}
              </span>
            </div>
          </div>

          <div>
            <Label htmlFor="collect-received-in">وسيلة التحصيل</Label>
            <select
              id="collect-received-in"
              className="input mt-1 w-full"
              value={receivedIn}
              onChange={(e) => setReceivedIn(e.target.value as 'cash' | 'bank')}
            >
              {(Object.keys(CASH_BANK_LABELS) as Array<'cash' | 'bank'>).map((value) => (
                <option key={value} value={value}>
                  {CASH_BANK_LABELS[value]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="collect-amount">المبلغ</Label>
            <input
              id="collect-amount"
              type="number"
              min="0"
              step="0.01"
              className="input mt-1 w-full"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="المتبقي بالكامل إن تُرك فارغاً"
            />
          </div>

          <div>
            <Label htmlFor="collect-paid-at">تاريخ التحصيل</Label>
            <input
              id="collect-paid-at"
              type="date"
              className="input mt-1 w-full"
              value={paidAt}
              onChange={(e) => setPaidAt(e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="collect-notes">ملاحظات</Label>
            <textarea
              id="collect-notes"
              className="input mt-1 min-h-[80px] w-full"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="اختياري"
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
            disabled={isPending || !invoice}
            onClick={confirm}
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            تأكيد التحصيل
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
