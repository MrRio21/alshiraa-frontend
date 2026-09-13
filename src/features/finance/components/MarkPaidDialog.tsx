import { useEffect, useMemo, useRef, useState } from 'react'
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
import {
  useMarkPaymentRequestPaid,
  useMarkPaymentRequestsPaidBatch,
} from '../hooks/useMarkPaymentRequestPaid'
import { useAccountsChart } from '../hooks/useAccountsChart'
import { cashBankPostingAccounts } from '../constants/finance.constants'
import {
  amountDisplay,
  chargeTypeDisplay,
  paymentRequestAmountNumber,
  sumPaymentRequestAmounts,
} from '../utils/paymentRequestDisplay'
import type { PaymentRequest } from '../types/paymentRequest.type'
import { t } from '@/i18n/t'

interface MarkPaidDialogProps {
  /** One or more pending payment requests to mark paid. */
  requests: PaymentRequest[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onPaid?: () => void
}

export function MarkPaidDialog({ requests, open, onOpenChange, onPaid }: MarkPaidDialogProps) {
  const [amount, setAmount] = useState('')
  const [accountId, setAccountId] = useState<number | ''>('')
  const [notes, setNotes] = useState('')
  const [receipt, setReceipt] = useState<File | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const single = useMarkPaymentRequestPaid()
  const batch = useMarkPaymentRequestsPaidBatch()
  const { data: chart = [], isLoading: chartLoading } = useAccountsChart(open)
  const cashBankAccounts = useMemo(() => cashBankPostingAccounts(chart), [chart])
  const isPending = single.isPending || batch.isPending
  const count = requests.length
  const isBatch = count > 1

  useEffect(() => {
    if (!open) {
      setAmount('')
      setAccountId('')
      setNotes('')
      setReceipt(null)
      if (fileRef.current) fileRef.current.value = ''
      return
    }
    if (requests.length === 1) {
      const n = paymentRequestAmountNumber(requests[0])
      setAmount(n != null ? String(n) : '')
    } else {
      setAmount('')
    }
    setAccountId('')
    setNotes('')
    setReceipt(null)
    if (fileRef.current) fileRef.current.value = ''
  }, [open, requests])

  const close = () => {
    if (isPending) return
    onOpenChange(false)
  }

  const parsedAmount = Number(amount)
  const amountOk = !isBatch && Number.isFinite(parsedAmount) && parsedAmount > 0
  const accountOk = typeof accountId === 'number' && accountId > 0
  const batchAmountsOk =
    isBatch &&
    requests.every((r) => {
      const n = paymentRequestAmountNumber(r)
      return n != null && n > 0
    })
  const canSubmit = accountOk && (isBatch ? batchAmountsOk : amountOk) && count > 0

  const confirm = () => {
    if (!canSubmit || typeof accountId !== 'number') return

    const shared = {
      status: 'paid' as const,
      account_id: accountId,
      notes: notes.trim() || undefined,
      receipt,
    }

    if (isBatch) {
      const items = requests.map((request) => ({
        id: request.id,
        data: {
          ...shared,
          amount: paymentRequestAmountNumber(request)!,
        },
      }))
      batch.mutate(
        { items },
        {
          onSuccess: () => {
            onOpenChange(false)
            onPaid?.()
          },
        }
      )
      return
    }

    single.mutate(
      {
        id: requests[0].id,
        data: {
          ...shared,
          amount: parsedAmount,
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
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isBatch ? `تأكيد سداد ${count} طلبات؟` : t('تأكيد سداد الفاتورة؟')}
          </DialogTitle>
          <DialogDescription>
            {isBatch
              ? t('يُسدَّد كل طلب بمبلغ رسمه من حساب الصندوق/البنك المختار. الملاحظات والإيصال اختياريان.')
              : t('أدخل مبلغ السداد واختر حساب الصندوق أو البنك. الملاحظات والإيصال اختياريان.')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {isBatch ? (
            <div className="max-h-36 space-y-1 overflow-y-auto rounded-md border border-slate-100 bg-slate-50 px-3 py-2 text-sm">
              <p className="font-medium text-slate-700">
                
                {t('الإجمالي:')} {sumPaymentRequestAmounts(requests) ?? '—'}
              </p>
              {requests.map((request) => (
                <div key={request.id} className="flex justify-between gap-2 text-slate-600">
                  <span>{chargeTypeDisplay(request) ?? `#${request.id}`}</span>
                  <span>{amountDisplay(request) ?? '—'}</span>
                </div>
              ))}
              {!batchAmountsOk ? (
                <p className="text-xs text-amber-800">{t('بعض الطلبات بلا مبلغ صالح على الرسم.')}</p>
              ) : null}
            </div>
          ) : requests[0] ? (
            <div className="rounded-md border border-slate-100 bg-slate-50 px-3 py-2 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">{t('الرسم')}</span>
                <span className="font-medium">
                  {chargeTypeDisplay(requests[0]) ?? `#${requests[0].id}`}
                </span>
              </div>
              <div className="mt-1 flex justify-between gap-2">
                <span className="text-slate-500">{t('مبلغ الرسم')}</span>
                <span className="font-medium">{amountDisplay(requests[0]) ?? '—'}</span>
              </div>
            </div>
          ) : null}

          <div>
            <Label>{t('الحالة')}</Label>
            <p className="mt-1 text-sm font-medium text-emerald-700">{t('مسدد')}</p>
          </div>

          {!isBatch ? (
            <div>
              <Label htmlFor="paid-amount">{t('مبلغ السداد')}</Label>
              <input
                id="paid-amount"
                type="number"
                min="0.01"
                step="0.01"
                className="input mt-1 w-full"
                dir="ltr"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
              />
            </div>
          ) : null}

          <div>
            <Label htmlFor="paid-account">{t('حساب الصندوق / البنك')}</Label>
            <select
              id="paid-account"
              className="input mt-1 w-full"
              value={accountId === '' ? '' : String(accountId)}
              onChange={(e) => {
                const v = e.target.value
                setAccountId(v ? Number(v) : '')
              }}
              disabled={chartLoading}
            >
              <option value="">
                {chartLoading ? t('جاري تحميل الحسابات...') : t('اختر حساب ترحيل')}
              </option>
              {cashBankAccounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.code} — {account.name_ar || account.code}
                </option>
              ))}
            </select>
            {!chartLoading && cashBankAccounts.length === 0 ? (
              <p className="mt-1 text-xs text-amber-800">
                
                {t('لا توجد حسابات صندوق/بنك ترحيلية. أضفها من دليل الحسابات أولاً.')}
              </p>
            ) : null}
          </div>

          <div>
            <Label htmlFor="paid-notes">{t('ملاحظات')}</Label>
            <textarea
              id="paid-notes"
              className="input mt-1 min-h-[80px] w-full"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('اختياري')}
            />
          </div>

          <div>
            <Label htmlFor="paid-receipt">{t('إيصال السداد')}</Label>
            <input
              id="paid-receipt"
              ref={fileRef}
              type="file"
              accept=".pdf,image/*"
              className="mt-1 block w-full text-sm text-slate-600 file:ms-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-medium"
              onChange={(e) => setReceipt(e.target.files?.[0] ?? null)}
            />
            <p className="mt-1 text-xs text-slate-500">{t('اختياري — يمكن السداد بدون إيصال.')}</p>
            {receipt && <p className="mt-1 text-xs text-slate-700">{receipt.name}</p>}
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" disabled={isPending} onClick={close}>
            
            {t('إغلاق')}
          </Button>
          <Button
            type="button"
            className="btn-primary"
            disabled={isPending || !canSubmit}
            onClick={confirm}
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {isBatch ? `تأكيد سداد ${count}` : t('تأكيد السداد')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
