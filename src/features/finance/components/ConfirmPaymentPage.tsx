import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import axios from 'axios'
import { ArrowRight, Loader2, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { getErrorMessage } from '@/lib/axios'
import { formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import { useCashBankAccounts } from '../hooks/useAccountsChart'
import { useConfirmPayment } from '../hooks/useMarkPaymentRequestPaid'
import { useConfirmPaymentPreview } from '../hooks/usePaymentRequests'
import {
  amountDisplay,
  chargeTypeDisplay,
  clientDisplayName,
  groupPaymentRequestsByShipment,
  paymentRequestAmountNumber,
  transactionNumberDisplay,
} from '../utils/paymentRequestDisplay'
import type { FinanceAccount } from '../types/financeAccount.type'
import type { PaymentRequest } from '../types/paymentRequest.type'
import { t } from '@/i18n/t'

function parseIds(raw: string | null): number[] {
  if (!raw?.trim()) return []
  return [
    ...new Set(
      raw
        .split(',')
        .map((part) => Number(part.trim()))
        .filter((id) => Number.isFinite(id) && id > 0)
    ),
  ]
}

function accountLabel(account: FinanceAccount): string {
  const name = account.name_ar?.trim() || account.name_en?.trim() || account.code
  return `${account.code} — ${name}`
}

function requestCurrency(request: PaymentRequest): string {
  return request.shipment_charge?.currency_code?.trim() || t('ر.س')
}

export function ConfirmPaymentPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const ids = useMemo(() => parseIds(searchParams.get('ids')), [searchParams])
  const { data: preview, isLoading, isError, error, refetch } = useConfirmPaymentPreview(
    ids,
    ids.length > 0
  )
  const { data: headers = [], isLoading: accountsLoading } = useCashBankAccounts(true)
  const { mutate, isPending } = useConfirmPayment()

  const requests = preview?.items ?? []

  const [amounts, setAmounts] = useState<Record<number, string>>({})
  const [headerId, setHeaderId] = useState<number | ''>('')
  const [accountId, setAccountId] = useState<number | ''>('')
  const [notes, setNotes] = useState('')
  const [receipt, setReceipt] = useState<File | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!requests.length) return
    setAmounts((prev) => {
      let changed = false
      const next = { ...prev }
      for (const request of requests) {
        if (next[request.id] != null && next[request.id] !== '') continue
        const n = paymentRequestAmountNumber(request)
        next[request.id] = n != null ? String(n) : ''
        changed = true
      }
      return changed ? next : prev
    })
  }, [requests])

  useEffect(() => {
    if (headerId !== '' || headers.length !== 1) return
    setHeaderId(headers[0].id)
  }, [headers, headerId])

  const selectedHeader = useMemo(
    () => headers.find((h) => h.id === headerId) ?? null,
    [headers, headerId]
  )
  const children: FinanceAccount[] = useMemo(() => {
    const list = selectedHeader?.children ?? []
    return list.filter((c) => !c.is_header && c.is_active !== false)
  }, [selectedHeader])

  useEffect(() => {
    if (accountId === '') return
    if (!children.some((c) => c.id === accountId)) {
      setAccountId('')
    }
  }, [children, accountId])

  useEffect(() => {
    if (accountId !== '' || children.length !== 1) return
    setAccountId(children[0].id)
  }, [children, accountId])

  const items = useMemo(() => {
    return requests.map((request) => {
      const raw = amounts[request.id]
      const amount = Number(raw)
      return {
        id: request.id,
        amount,
        valid: Number.isFinite(amount) && amount > 0,
      }
    })
  }, [requests, amounts])

  const groups = useMemo(() => groupPaymentRequestsByShipment(requests), [requests])
  const currency = requests[0] ? requestCurrency(requests[0]) : t('ر.س')
  const total = items.reduce((sum, item) => (item.valid ? sum + item.amount : sum), 0)
  const allAmountsOk = items.length > 0 && items.every((item) => item.valid)
  const selectedChild = children.find((child) => child.id === accountId) ?? null
  const canSubmit =
    allAmountsOk && typeof accountId === 'number' && accountId > 0 && !isPending

  const submitHint = !allAmountsOk
    ? t('أدخل مبلغاً صحيحاً لكل طلب')
    : accountId === ''
      ? t('اختر حساب الصندوق أو البنك')
      : null

  const confirm = () => {
    if (!canSubmit || typeof accountId !== 'number') return
    mutate(
      {
        account_id: accountId,
        notes: notes.trim() || undefined,
        receipt,
        items: items.map((item) => ({ id: item.id, amount: item.amount })),
      },
      {
        onSuccess: () => navigate('/finance/payment-requests', { replace: true }),
      }
    )
  }

  if (ids.length === 0) {
    return (
      <div className="animate-slide-up space-y-4 py-16 text-center">
        <p className="text-slate-600">{t('لم يتم تحديد طلبات سداد.')}</p>
        <Link to="/finance/payment-requests" className="btn-secondary inline-flex">
          {t('العودة للقائمة')}
        </Link>
      </div>
    )
  }

  if (isError) {
    const isForbidden = axios.isAxiosError(error) && error.response?.status === 403
    return (
      <div className="animate-slide-up flex flex-col items-center justify-center gap-4 py-16">
        <p className={`font-medium ${isForbidden ? 'text-amber-800' : 'text-red-600'}`}>
          {isForbidden
            ? t('ليس لديك صلاحية لتأكيد السداد')
            : getErrorMessage(error, t('تعذر تحميل طلبات السداد للتأكيد'))}
        </p>
        <div className="flex gap-2">
          <button type="button" className="btn-primary" onClick={() => refetch()}>
            {t('إعادة المحاولة')}
          </button>
          <Link to="/finance/payment-requests" className="btn-secondary">
            {t('العودة')}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="animate-slide-up mx-auto max-w-3xl space-y-5 pb-28">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
            <Wallet className="h-5 w-5 text-navy-700" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">{t('تأكيد السداد')}</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              {ids.length === 1
                ? t('راجع المبلغ واختر حساب الدفع ثم أكّد.')
                : `${ids.length} ${t('طلبات')} — ${t('راجع المبالغ واختر حساب الدفع ثم أكّد.')}`}
            </p>
          </div>
        </div>
        <Link
          to="/finance/payment-requests"
          className="btn-secondary btn-sm inline-flex items-center gap-1"
        >
          <ArrowRight className="h-4 w-4" />
          {t('رجوع')}
        </Link>
      </div>

      <section className="card overflow-hidden">
        <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-3">
          <p className="text-xs font-medium text-slate-500">{t('الخطوة 1')}</p>
          <h2 className="text-sm font-semibold text-slate-800">{t('المبالغ')}</h2>
        </div>
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
          </div>
        ) : requests.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-slate-500">
            {t('بعض طلبات السداد غير موجودة')}
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {groups.map((group) => {
              const first = group.requests[0]
              return (
                <div key={group.key} data-testid={`confirm-group-${group.key}`}>
                  <div className="bg-slate-50/60 px-4 py-2 text-xs text-slate-500">
                    <span className="font-medium text-slate-700" dir="ltr">
                      {transactionNumberDisplay(first) ?? '—'}
                    </span>
                    <span className="mx-2">·</span>
                    <span>{clientDisplayName(first) ?? t('عميل غير محدد')}</span>
                  </div>
                  {group.requests.map((request) => {
                    const item = items.find((row) => row.id === request.id)
                    const invalid = Boolean(amounts[request.id]) && !item?.valid
                    return (
                      <div
                        key={request.id}
                        className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                        data-testid={`confirm-item-${request.id}`}
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800">
                            {chargeTypeDisplay(request) ?? `${t('طلب')} #${request.id}`}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {t('مبلغ الرسم:')} {amountDisplay(request) ?? '—'}
                          </p>
                        </div>
                        <div className="w-full sm:w-48">
                          <Label htmlFor={`amount-${request.id}`}>{t('مبلغ السداد')}</Label>
                          <input
                            id={`amount-${request.id}`}
                            data-testid={`confirm-amount-${request.id}`}
                            type="number"
                            min="0.01"
                            step="0.01"
                            className={`input mt-1 w-full ${invalid ? 'input-error' : ''}`}
                            dir="ltr"
                            value={amounts[request.id] ?? ''}
                            onChange={(e) =>
                              setAmounts((prev) => ({ ...prev, [request.id]: e.target.value }))
                            }
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>
        )}
      </section>

      <section className="card space-y-4 p-4">
        <div>
          <p className="text-xs font-medium text-slate-500">{t('الخطوة 2')}</p>
          <h2 className="text-sm font-semibold text-slate-800">{t('حساب الدفع')}</h2>
          <p className="mt-1 text-xs text-slate-500">
            {t('اختر الصندوق أو البنك، ثم الحساب الذي يُرحَّل إليه القيد.')}
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="pay-header">{t('الصندوق أو البنك')}</Label>
            <select
              id="pay-header"
              data-testid="pay-header"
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
                  {accountLabel(header)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="pay-child">{t('حساب الترحيل')}</Label>
            <select
              id="pay-child"
              data-testid="pay-child"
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
                  ? t('اختر الصندوق أو البنك أولاً')
                  : children.length === 0
                    ? t('لا توجد حسابات فرعية')
                    : t('اختر حساب الترحيل')}
              </option>
              {children.map((child) => (
                <option key={child.id} value={child.id}>
                  {accountLabel(child)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="card space-y-4 p-4">
        <div>
          <p className="text-xs font-medium text-slate-500">{t('الخطوة 3')}</p>
          <h2 className="text-sm font-semibold text-slate-800">{t('ملاحظات وإيصال (اختياري)')}</h2>
        </div>
        <div>
          <Label htmlFor="confirm-notes">{t('ملاحظات')}</Label>
          <textarea
            id="confirm-notes"
            className="input mt-1 min-h-[80px] w-full"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t('اختياري')}
          />
        </div>
        <div>
          <Label htmlFor="confirm-receipt">{t('إيصال السداد')}</Label>
          <input
            id="confirm-receipt"
            ref={fileRef}
            type="file"
            accept=".pdf,image/*"
            className="mt-1 block w-full text-sm text-slate-600 file:ms-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-medium"
            onChange={(e) => setReceipt(e.target.files?.[0] ?? null)}
          />
          <p className="mt-1 text-xs text-slate-500">
            {t('اختياري — إن وُجد يُرفق بأول رسم فقط.')}
          </p>
          {receipt ? <p className="mt-1 text-xs text-slate-700">{receipt.name}</p> : null}
        </div>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:static sm:inset-auto sm:z-auto sm:rounded-2xl sm:border sm:bg-white sm:px-4 sm:py-4 sm:backdrop-blur-none">
        <div className="mx-auto flex max-w-3xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs text-slate-500">{t('الإجمالي')}</p>
            <p className="text-xl font-bold text-navy-800" data-testid="confirm-total">
              {formatInvoiceMoney(total, currency)}
            </p>
            <p className="mt-0.5 text-xs text-slate-500" data-testid="confirm-account-hint">
              {selectedChild
                ? accountLabel(selectedChild)
                : selectedHeader
                  ? t('اختر حساب الترحيل')
                  : t('لم يُحدد حساب')}
            </p>
            {submitHint ? <p className="mt-1 text-xs text-amber-700">{submitHint}</p> : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => navigate('/finance/payment-requests')}
            >
              {t('إلغاء')}
            </Button>
            <Button
              type="button"
              className="btn-primary"
              data-testid="confirm-submit"
              disabled={!canSubmit}
              onClick={confirm}
            >
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {t('تأكيد السداد')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
