import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Loader2, Plus, Receipt, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { todayIsoDate } from '../constants/finance.constants'
import { useCashBankAccounts } from '../hooks/useAccountsChart'
import { useCreateGeneralExpense } from '../hooks/useGeneralExpenses'
import { openBlobInNewTab } from '../utils/authorizedDownload'
import { formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import type { FinanceAccount } from '../types/financeAccount.type'
import { t } from '@/i18n/t'

interface LineDraft {
  key: string
  category: string
  description: string
  amount: string
}

function newLine(): LineDraft {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    category: '',
    description: '',
    amount: '',
  }
}

export function CreatePaymentVoucherPage() {
  const navigate = useNavigate()
  const [lines, setLines] = useState<LineDraft[]>(() => [newLine()])
  const [headerId, setHeaderId] = useState<number | ''>('')
  const [accountId, setAccountId] = useState<number | ''>('')
  const [expenseDate, setExpenseDate] = useState(() => todayIsoDate())
  const [reference, setReference] = useState('')
  const [notes, setNotes] = useState('')
  const [printVoucher, setPrintVoucher] = useState(true)
  const { mutate, isPending } = useCreateGeneralExpense()
  const { data: headers = [], isLoading: accountsLoading } = useCashBankAccounts(true)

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

  const parsedLines = useMemo(() => {
    return lines.map((line) => {
      const category = line.category.trim()
      const description = line.description.trim()
      const amount = Number(line.amount)
      const valid =
        Boolean(category) && Boolean(description) && Number.isFinite(amount) && amount > 0
      return { category, description, amount, valid }
    })
  }, [lines])

  const total = parsedLines.reduce((sum, line) => (line.valid ? sum + line.amount : sum), 0)
  const allLinesOk = parsedLines.length > 0 && parsedLines.every((line) => line.valid)

  const canSubmit =
    !isPending && allLinesOk && typeof accountId === 'number' && accountId > 0

  const updateLine = (key: string, patch: Partial<LineDraft>) => {
    setLines((prev) => prev.map((line) => (line.key === key ? { ...line, ...patch } : line)))
  }

  const removeLine = (key: string) => {
    setLines((prev) => (prev.length <= 1 ? prev : prev.filter((line) => line.key !== key)))
  }

  const confirm = () => {
    if (!canSubmit || typeof accountId !== 'number') return
    mutate(
      {
        account_id: accountId,
        expense_date: expenseDate || undefined,
        reference: reference.trim() || undefined,
        notes: notes.trim() || undefined,
        print: printVoucher,
        lines: parsedLines.map((line) => ({
          category: line.category,
          description: line.description,
          amount: line.amount,
        })),
      },
      {
        onSuccess: (result) => {
          if (result.kind === 'voucher') {
            openBlobInNewTab(result.voucher)
          }
          navigate('/finance/expenses')
        },
      }
    )
  }

  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
            <Receipt className="h-5 w-5 text-navy-700" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">{t('تسجيل مصروف عام')}</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              
              {t('أدخل البيانات الأساسية ثم أضف بنود المصروف في الجدول')}
            </p>
          </div>
        </div>
        <Link
          to="/finance/expenses"
          className="btn-secondary btn-sm inline-flex items-center gap-1"
        >
          <ArrowRight className="h-4 w-4" />
          
          {t('رجوع')}
        </Link>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-4 py-3 text-sm font-medium text-slate-700">
          
          {t('البيانات الأساسية')}
        </div>
        <div className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <Label htmlFor="expense-header">{t('الحساب الرئيسي')}</Label>
            <select
              id="expense-header"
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
            <Label htmlFor="expense-account">{t('الحساب الفرعي (ترحيل)')}</Label>
            <select
              id="expense-account"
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
            <Label htmlFor="expense-date">{t('التاريخ')}</Label>
            <input
              id="expense-date"
              type="date"
              className="input mt-1 w-full"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="expense-ref">{t('المرجع')}</Label>
            <input
              id="expense-ref"
              className="input mt-1 w-full"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="expense-notes">{t('ملاحظات')}</Label>
            <textarea
              id="expense-notes"
              className="input mt-1 min-h-[72px] w-full"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
          <div className="flex items-end sm:col-span-2 lg:col-span-3">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={printVoucher}
                onChange={(e) => setPrintVoucher(e.target.checked)}
              />
              
              {t('طباعة المصروف بعد التأكيد')}
            </label>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <span className="text-sm font-medium text-slate-700">{t('بنود المصروف')}</span>
          <Button
            type="button"
            variant="outline"
            className="btn-sm"
            onClick={() => setLines((prev) => [...prev, newLine()])}
          >
            <Plus className="h-4 w-4" />
            
            {t('إضافة بند')}
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px]">
            <thead>
              <tr className="table-header">
                <th className="table-cell w-12">#</th>
                <th className="table-cell min-w-[140px]">{t('التصنيف')}</th>
                <th className="table-cell min-w-[180px]">{t('الوصف')}</th>
                <th className="table-cell w-40">{t('المبلغ')}</th>
                <th className="table-cell w-20">{t('حذف')}</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line, index) => (
                <tr key={line.key} className="table-row align-top">
                  <td className="table-cell text-slate-500">{index + 1}</td>
                  <td className="table-cell">
                    <input
                      className="input w-full"
                      value={line.category}
                      onChange={(e) => updateLine(line.key, { category: e.target.value })}
                      placeholder={t('التصنيف')}
                      maxLength={100}
                      aria-label={`تصنيف البند ${index + 1}`}
                    />
                  </td>
                  <td className="table-cell">
                    <input
                      className="input w-full"
                      value={line.description}
                      onChange={(e) => updateLine(line.key, { description: e.target.value })}
                      placeholder={t('وصف البند')}
                      maxLength={255}
                      aria-label={`وصف البند ${index + 1}`}
                    />
                  </td>
                  <td className="table-cell">
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      className="input w-full"
                      dir="ltr"
                      value={line.amount}
                      onChange={(e) => updateLine(line.key, { amount: e.target.value })}
                      placeholder="0.00"
                      aria-label={`مبلغ البند ${index + 1}`}
                    />
                  </td>
                  <td className="table-cell">
                    <Button
                      type="button"
                      variant="ghost"
                      className="btn-sm text-red-600 hover:bg-red-50 hover:text-red-700"
                      disabled={lines.length <= 1}
                      onClick={() => removeLine(line.key)}
                      aria-label={`حذف البند ${index + 1}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200 bg-slate-50">
                <td className="table-cell font-semibold text-slate-800" colSpan={3}>
                  
                  {t('الإجمالي')}
                </td>
                <td className="table-cell font-semibold text-slate-800" dir="ltr">
                  {formatInvoiceMoney(total)}
                </td>
                <td className="table-cell" />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={() => navigate('/finance/expenses')}
        >
          
          {t('إلغاء')}
        </Button>
        <Button type="button" className="btn-primary" disabled={!canSubmit} onClick={confirm}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          
          {t('حفظ المصروف')}
        </Button>
      </div>
    </div>
  )
}
