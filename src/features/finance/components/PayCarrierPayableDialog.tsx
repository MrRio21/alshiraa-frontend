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
import { usePayCarrierPayable } from '../hooks/useCarrierPayables'
import { formatFinancePartyName, formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import type { CarrierPayableDetail, CarrierPayableOrderItem } from '../types/carrierPayable.type'
import type { FinanceAccount } from '../types/financeAccount.type'
import { t } from '@/i18n/t'

interface Props {
  carrier: CarrierPayableDetail | null
  order: CarrierPayableOrderItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onPaid?: () => void
}

export function PayCarrierPayableDialog({ carrier, order, open, onOpenChange, onPaid }: Props) {
  const { data: headers = [], isLoading: accountsLoading } = useCashBankAccounts(open)
  const [headerId, setHeaderId] = useState<number | ''>('')
  const [accountId, setAccountId] = useState<number | ''>('')
  const [amount, setAmount] = useState('')
  const [paidAt, setPaidAt] = useState(todayIsoDate)
  const [notes, setNotes] = useState('')
  const { mutate, isPending } = usePayCarrierPayable()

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

  const remaining = order?.remaining_amount
  const canSubmit =
    !isPending && carrier != null && order != null && typeof accountId === 'number' && accountId > 0

  const confirm = () => {
    if (!carrier || !order || typeof accountId !== 'number') return
    const numericAmount = amount.trim() === '' ? undefined : Number(amount)
    mutate(
      {
        carrierId: carrier.id,
        payload: {
          transport_order_id: order.id,
          account_id: accountId,
          amount: numericAmount && Number.isFinite(numericAmount) ? numericAmount : undefined,
          paid_at: paidAt || undefined,
          notes: notes.trim() || undefined,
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
          <DialogTitle>{t('سداد ذمة الناقل')}</DialogTitle>
          <DialogDescription>
            {t('اختر حساب الصندوق أو البنك. اترك المبلغ فارغاً لسداد المتبقي كاملاً.')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1 text-sm">
          <div className="space-y-1 rounded-md border border-slate-100 bg-slate-50 px-3 py-2">
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">{t('الناقل')}</span>
              <span className="font-medium">
                {formatFinancePartyName({
                  name_ar: carrier?.name_ar,
                  name_en: carrier?.name_en,
                  code: carrier?.carrier_code,
                })}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">{t('أمر النقل')}</span>
              <span className="font-mono font-medium" dir="ltr">
                {order?.order_number ?? '—'}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">{t('المتبقي')}</span>
              <span className="font-medium">
                {formatInvoiceMoney(remaining, order?.currency_code ?? carrier?.currency_code)}
              </span>
            </div>
          </div>

          <div>
            <Label htmlFor="carrier-pay-header">{t('الحساب الرئيسي')}</Label>
            <select
              id="carrier-pay-header"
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
            <Label htmlFor="carrier-pay-account">{t('الحساب الفرعي (ترحيل)')}</Label>
            <select
              id="carrier-pay-account"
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
            <Label htmlFor="carrier-pay-amount">{t('المبلغ')}</Label>
            <input
              id="carrier-pay-amount"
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
            <Label htmlFor="carrier-pay-date">{t('تاريخ السداد')}</Label>
            <input
              id="carrier-pay-date"
              type="date"
              className="input mt-1 w-full"
              value={paidAt}
              onChange={(e) => setPaidAt(e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="carrier-pay-notes">{t('ملاحظات')}</Label>
            <textarea
              id="carrier-pay-notes"
              className="input mt-1 min-h-[80px] w-full"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('اختياري')}
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" disabled={isPending} onClick={close}>
            {t('إلغاء')}
          </Button>
          <Button type="button" className="btn-primary" disabled={!canSubmit} onClick={confirm}>
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {t('تأكيد السداد')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
