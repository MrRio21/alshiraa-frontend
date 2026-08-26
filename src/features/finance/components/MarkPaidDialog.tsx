import { useEffect, useRef, useState } from 'react'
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
import { useMarkPaymentRequestPaid } from '../hooks/useMarkPaymentRequestPaid'
import { PAID_FROM_LABELS } from '../utils/paymentRequestLabels'
import type { PaidFrom, PaymentRequest } from '../types/paymentRequest.type'

interface MarkPaidDialogProps {
  request: PaymentRequest | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onPaid?: () => void
}

export function MarkPaidDialog({ request, open, onOpenChange, onPaid }: MarkPaidDialogProps) {
  const [paidFrom, setPaidFrom] = useState<PaidFrom | ''>('')
  const [notes, setNotes] = useState('')
  const [receipt, setReceipt] = useState<File | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const { mutate, isPending } = useMarkPaymentRequestPaid()

  useEffect(() => {
    if (!open) {
      setPaidFrom('')
      setNotes('')
      setReceipt(null)
      if (fileRef.current) fileRef.current.value = ''
    }
  }, [open])

  const close = () => {
    if (isPending) return
    onOpenChange(false)
  }

  const confirm = () => {
    if (!request) return
    mutate(
      {
        id: request.id,
        data: {
          status: 'paid',
          paid_from: paidFrom || undefined,
          notes: notes.trim() || undefined,
          receipt,
        },
      },
      {
        onSuccess: () => {
          onOpenChange(false)
          onPaid?.()
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle>تأكيد سداد الفاتورة؟</DialogTitle>
          <DialogDescription>
            سيتم تعليم طلب السداد كمسدد. الإيصال ووسيلة السداد اختياريان.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          <div>
            <Label>الحالة</Label>
            <p className="mt-1 text-sm font-medium text-emerald-700">مسدد</p>
          </div>

          <div>
            <Label htmlFor="paid-from">وسيلة السداد</Label>
            <select
              id="paid-from"
              className="input mt-1 w-full"
              value={paidFrom}
              onChange={(e) => setPaidFrom(e.target.value as PaidFrom | '')}
            >
              <option value="">بدون تحديد (الافتراضي في النظام)</option>
              {(Object.keys(PAID_FROM_LABELS) as PaidFrom[]).map((value) => (
                <option key={value} value={value}>
                  {PAID_FROM_LABELS[value]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="paid-notes">ملاحظات</Label>
            <textarea
              id="paid-notes"
              className="input mt-1 min-h-[80px] w-full"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="اختياري"
            />
          </div>

          <div>
            <Label htmlFor="paid-receipt">إيصال السداد</Label>
            <input
              id="paid-receipt"
              ref={fileRef}
              type="file"
              accept=".pdf,image/*"
              className="mt-1 block w-full text-sm text-slate-600 file:ml-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-medium"
              onChange={(e) => setReceipt(e.target.files?.[0] ?? null)}
            />
            <p className="mt-1 text-xs text-slate-500">اختياري — يمكن السداد بدون إيصال.</p>
            {receipt && <p className="mt-1 text-xs text-slate-700">{receipt.name}</p>}
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" disabled={isPending} onClick={close}>
            إغلاق
          </Button>
          <Button type="button" className="btn-primary" disabled={isPending || !request} onClick={confirm}>
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            تأكيد السداد
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
