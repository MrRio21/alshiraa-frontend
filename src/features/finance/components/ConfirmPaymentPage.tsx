import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import axios from 'axios'
import { ArrowRight, Loader2, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { getErrorMessage } from '@/lib/axios'
import { useCashBankAccounts } from '../hooks/useAccountsChart'
import { useConfirmPayment } from '../hooks/useMarkPaymentRequestPaid'
import { useConfirmPaymentPreview } from '../hooks/usePaymentRequests'
import {
  amountDisplay,
  chargeTypeDisplay,
  paymentRequestAmountNumber,
  transactionNumberDisplay,
} from '../utils/paymentRequestDisplay'
import { formatQty } from '@/features/shipments/utils/shipmentLabels'
import type { FinanceAccount } from '../types/financeAccount.type'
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
      const next = { ...prev }
      for (const request of requests) {
        if (next[request.id] != null && next[request.id] !== '') continue
        const n = paymentRequestAmountNumber(request)
        next[request.id] = n != null ? String(n) : ''
      }
      return next
    })
  }, [requests])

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

  const total = items.reduce((sum, item) => (item.valid ? sum + item.amount : sum), 0)
  const allAmountsOk = items.length > 0 && items.every((item) => item.valid)
  const canSubmit =
    allAmountsOk && typeof accountId === 'number' && accountId > 0 && !isPending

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
    <div className="animate-slide-up mx-auto max-w-3xl space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
            <Wallet className="h-5 w-5 text-navy-700" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">
              
              {t('تأكيد سداد')} {ids.length}  {t('طلب')}{ids.length > 1 ? t('ات') : ''}{t('؟')}
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              
              {t('حدّد مبلغ كل رسم، ثم اختر حساب الصندوق أو البنك (رئيسي ثم فرعي). الدفعات المقدمة تُطبَّق عند إصدار فاتورة العميل فقط. الملاحظات والإيصال اختياريان.')}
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

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-4 py-3 text-sm font-medium text-slate-700">
          
          {t('الرسوم والمبالغ')}
        </div>
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {requests.map((request) => (
              <div
                key={request.id}
                className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-end sm:justify-between"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="font-medium text-slate-800">
                    {chargeTypeDisplay(request) ?? `طلب #${request.id}`}
                  </p>
                  <p className="text-xs text-slate-500" dir="ltr">
                    {transactionNumberDisplay(request) ?? '—'}
                    {' · '}
                    
                    {t('مبلغ الرسم:')} {amountDisplay(request) ?? '—'}
                  </p>
                </div>
                <div className="w-full sm:w-44">
                  <Label htmlFor={`amount-${request.id}`}>{t('مبلغ السداد')}</Label>
                  <input
                    id={`amount-${request.id}`}
                    type="number"
                    min="0.01"
                    step="0.01"
                    className="input mt-1 w-full"
                    dir="ltr"
                    value={amounts[request.id] ?? ''}
                    onChange={(e) =>
                      setAmounts((prev) => ({ ...prev, [request.id]: e.target.value }))
                    }
                  />
                </div>
              </div>
            ))}
            <div className="flex justify-between bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800">
              <span>{t('الإجمالي')}</span>
              <span dir="ltr">{formatQty(total)}  {t('ر.س')}</span>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="pay-header">{t('الحساب الرئيسي')}</Label>
            <select
              id="pay-header"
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
            <Label htmlFor="pay-child">{t('الحساب الفرعي (ترحيل)')}</Label>
            <select
              id="pay-child"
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

        <div className="flex flex-wrap justify-end gap-2 pt-1">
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
            disabled={!canSubmit}
            onClick={confirm}
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            
            {t('تأكيد سداد')} {requests.length || ids.length}
          </Button>
        </div>
      </div>
    </div>
  )
}
