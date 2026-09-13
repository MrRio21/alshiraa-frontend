import { useEffect, useMemo, useState } from 'react'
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
import { useCashBankAccounts } from '../hooks/useAccountsChart'
import { useCollectClientInvoice } from '../hooks/useIssueClientInvoice'
import { openBlobInNewTab } from '../utils/authorizedDownload'
import { formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import type { ClientInvoice } from '../types/clientInvoice.type'
import type { FinanceAccount } from '../types/financeAccount.type'
import { t } from '@/i18n/t'

interface Props {
  invoice: ClientInvoice | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onCollected?: () => void
}

export function CollectInvoiceDialog({ invoice, open, onOpenChange, onCollected }: Props) {
  const { data: headers = [], isLoading: accountsLoading } = useCashBankAccounts(open)
  const [headerId, setHeaderId] = useState<number | ''>('')
  const [accountId, setAccountId] = useState<number | ''>('')
  const [amount, setAmount] = useState('')
  const [paidAt, setPaidAt] = useState(todayIsoDate)
  const [notes, setNotes] = useState('')
  const [printReceipt, setPrintReceipt] = useState(true)
  const { mutate, isPending } = useCollectClientInvoice()

  const selectedHeader = useMemo(
    () => headers.find((h) => h.id === headerId) ?? null,
    [headers, headerId]
  )
  const children: FinanceAccount[] = useMemo(() => {
    const list = selectedHeader?.children ?? []
    return list.filter((c) => !c.is_header && c.is_active !== false)
  }, [selectedHeader])

  useEffect(() => {
    if (!open) {
      setHeaderId('')
      setAccountId('')
      setAmount('')
      setPaidAt(todayIsoDate())
      setNotes('')
      setPrintReceipt(true)
    }
  }, [open])

  useEffect(() => {
    if (accountId === '') return
    if (!children.some((c) => c.id === accountId)) {
      setAccountId('')
    }
  }, [children, accountId])

  const close = () => {
    if (isPending) return
    onOpenChange(false)
  }

  const canSubmit =
    !isPending &&
    invoice != null &&
    typeof accountId === 'number' &&
    accountId > 0

  const confirm = () => {
    if (!invoice || typeof accountId !== 'number') return
    const numericAmount = amount.trim() === '' ? undefined : Number(amount)
    mutate(
      {
        id: invoice.id,
        payload: {
          account_id: accountId,
          amount: numericAmount && Number.isFinite(numericAmount) ? numericAmount : undefined,
          paid_at: paidAt || undefined,
          notes: notes.trim() || undefined,
          print: printReceipt,
        },
      },
      {
        onSuccess: (result) => {
          if (result.kind === 'receipt') {
            openBlobInNewTab(result.receipt)
          }
          onOpenChange(false)
          onCollected?.()
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('تحصيل الفاتورة')}</DialogTitle>
          <DialogDescription>
            
            {t('اختر حساب الصندوق أو البنك (رئيسي ثم فرعي). اترك المبلغ فارغاً لتحصيل المتبقي كاملاً.')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1 text-sm">
          <div className="space-y-1 rounded-md border border-slate-100 bg-slate-50 px-3 py-2">
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">{t('رقم الفاتورة')}</span>
              <span className="font-mono font-medium" dir="ltr">
                {invoice?.invoice_number ?? '—'}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">{t('المتبقي')}</span>
              <span className="font-medium">
                {formatInvoiceMoney(invoice?.remaining_amount, invoice?.currency_code)}
              </span>
            </div>
          </div>

          <div>
            <Label htmlFor="collect-header">{t('الحساب الرئيسي')}</Label>
            <select
              id="collect-header"
              className="input mt-1 w-full"
              value={headerId === '' ? '' : String(headerId)}
              disabled={accountsLoading}
              onChange={(e) => {
                const v = e.target.value
                setHeaderId(v ? Number(v) : '')
                setAccountId('')
              }}
            >
              <option value="">
                {accountsLoading ? t('جاري التحميل...') : t('اختر الصندوق أو البنك')}
              </option>
              {headers.map((header) => (
                <option key={header.id} value={header.id}>
                  {header.code} — {header.name_ar || header.code}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="collect-account">{t('الحساب الفرعي (ترحيل)')}</Label>
            <select
              id="collect-account"
              className="input mt-1 w-full"
              value={accountId === '' ? '' : String(accountId)}
              disabled={!selectedHeader || children.length === 0}
              onChange={(e) => {
                const v = e.target.value
                setAccountId(v ? Number(v) : '')
              }}
            >
              <option value="">
                {!selectedHeader
                  ? t('اختر الحساب الرئيسي أولاً')
                  : children.length === 0
                    ? t('لا توجد حسابات فرعية')
                    : t('اختر حساب الترحيل')}
              </option>
              {children.map((child) => (
                <option key={child.id} value={child.id}>
                  {child.code} — {child.name_ar || child.code}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="collect-amount">{t('المبلغ')}</Label>
            <input
              id="collect-amount"
              type="number"
              min="0"
              step="0.01"
              className="input mt-1 w-full"
              dir="ltr"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={t('المتبقي بالكامل إن تُرك فارغاً')}
            />
          </div>

          <div>
            <Label htmlFor="collect-paid-at">{t('تاريخ التحصيل')}</Label>
            <input
              id="collect-paid-at"
              type="date"
              className="input mt-1 w-full"
              value={paidAt}
              onChange={(e) => setPaidAt(e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="collect-notes">{t('ملاحظات')}</Label>
            <textarea
              id="collect-notes"
              className="input mt-1 min-h-[80px] w-full"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('اختياري')}
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={printReceipt}
              onChange={(e) => setPrintReceipt(e.target.checked)}
            />
            
            {t('طباعة إيصال التحصيل بعد التأكيد')}
          </label>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" disabled={isPending} onClick={close}>
            
            {t('إلغاء')}
          </Button>
          <Button
            type="button"
            className="btn-primary"
            disabled={!canSubmit}
            onClick={confirm}
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            
            {t('تأكيد التحصيل')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
