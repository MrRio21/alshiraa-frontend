import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Loader2, Paperclip, Plus, Receipt, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { SupplierSelect } from '@/features/suppliers/components/SupplierSelect'
import { validateExpenseReceiptFile } from '@/features/transport/utils/expenseFileValidation'
import { todayIsoDate } from '../constants/finance.constants'
import { useCashBankAccounts } from '../hooks/useAccountsChart'
import { useCreateGeneralExpense } from '../hooks/useGeneralExpenses'
import { openBlobInNewTab } from '../utils/authorizedDownload'
import { formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import type { FinanceAccount } from '../types/financeAccount.type'
import { toast } from 'sonner'
import { t } from '@/i18n/t'

interface LineDraft {
  key: string
  category: string
  description: string
  amount: string
  file: File | null
}

function newLine(): LineDraft {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    category: '',
    description: '',
    amount: '',
    file: null,
  }
}

export function CreatePaymentVoucherPage() {
  const navigate = useNavigate()
  const [isPurchaseInvoice, setIsPurchaseInvoice] = useState(false)
  const [lines, setLines] = useState<LineDraft[]>(() => [newLine()])
  const [headerId, setHeaderId] = useState<number | ''>('')
  const [accountId, setAccountId] = useState<number | ''>('')
  const [expenseDate, setExpenseDate] = useState(() => todayIsoDate())
  const [reference, setReference] = useState('')
  const [notes, setNotes] = useState('')
  const [supplierId, setSupplierId] = useState<number | null>(null)
  const [invoiceNumber, setInvoiceNumber] = useState('')
  const [taxAmount, setTaxAmount] = useState('0')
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

  const parsedTax = Number(taxAmount)
  const taxOk = taxAmount.trim() === '' || (Number.isFinite(parsedTax) && parsedTax >= 0)

  const parsedLines = useMemo(() => {
    return lines.map((line) => {
      const category = line.category.trim()
      const description = line.description.trim()
      const amount = Number(line.amount)
      const valid = isPurchaseInvoice
        ? Boolean(description) && Number.isFinite(amount) && amount > 0
        : Boolean(category) && Boolean(description) && Number.isFinite(amount) && amount > 0
      return { category, description, amount, file: line.file, valid }
    })
  }, [lines, isPurchaseInvoice])

  const net = parsedLines.reduce((sum, line) => (line.valid ? sum + line.amount : sum), 0)
  const tax = isPurchaseInvoice && taxOk && taxAmount.trim() !== '' ? parsedTax : 0
  const total = net + tax
  const allLinesOk = parsedLines.length > 0 && parsedLines.every((line) => line.valid)
  const purchaseOk =
    supplierId != null && supplierId > 0 && invoiceNumber.trim() !== '' && allLinesOk && taxOk
  const canSubmit =
    !isPending &&
    typeof accountId === 'number' &&
    accountId > 0 &&
    (isPurchaseInvoice ? purchaseOk : allLinesOk)

  const updateLine = (key: string, patch: Partial<LineDraft>) => {
    setLines((prev) => prev.map((line) => (line.key === key ? { ...line, ...patch } : line)))
  }

  const removeLine = (key: string) => {
    setLines((prev) => (prev.length <= 1 ? prev : prev.filter((line) => line.key !== key)))
  }

  const attachLineFile = (key: string, file: File | undefined) => {
    if (!file) return
    const check = validateExpenseReceiptFile(file)
    if (!check.valid) {
      toast.error(check.message ?? t('نوع الملف غير مدعوم'))
      return
    }
    updateLine(key, { file })
  }

  const confirm = () => {
    if (!canSubmit || typeof accountId !== 'number') return
    mutate(
      {
        account_id: accountId,
        is_purchase_invoice: isPurchaseInvoice,
        expense_date: expenseDate || undefined,
        reference: isPurchaseInvoice ? invoiceNumber.trim() : reference.trim() || undefined,
        notes: notes.trim() || undefined,
        supplier_id: isPurchaseInvoice ? supplierId : null,
        invoice_number: isPurchaseInvoice ? invoiceNumber.trim() : null,
        tax_amount: isPurchaseInvoice ? tax : undefined,
        print: printVoucher,
        lines: parsedLines.map((line) => ({
          category: isPurchaseInvoice ? 'purchase' : line.category,
          description: line.description,
          amount: line.amount,
          file: line.file,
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
              {t('اختر مصروف عادي أو فاتورة مشتريات، ثم أرفق مستنداً مع كل بند.')}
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
          <div className="sm:col-span-2 lg:col-span-3">
            <p className="mb-2 text-sm font-medium text-slate-700">{t('نوع المصروف')}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="expense-type-normal"
                className={`rounded-xl border px-3 py-2 text-sm font-medium ${
                  !isPurchaseInvoice
                    ? 'border-navy-600 bg-navy-50 text-navy-800'
                    : 'border-slate-200 text-slate-600'
                }`}
                onClick={() => setIsPurchaseInvoice(false)}
              >
                {t('مصروف عادي')}
              </button>
              <button
                type="button"
                data-testid="expense-type-purchase"
                className={`rounded-xl border px-3 py-2 text-sm font-medium ${
                  isPurchaseInvoice
                    ? 'border-navy-600 bg-navy-50 text-navy-800'
                    : 'border-slate-200 text-slate-600'
                }`}
                onClick={() => setIsPurchaseInvoice(true)}
              >
                {t('فاتورة مشتريات')}
              </button>
            </div>
          </div>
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
          {isPurchaseInvoice ? (
            <>
              <div className="sm:col-span-2">
                <Label>{t('المورد')}</Label>
                <div className="mt-1">
                  <SupplierSelect value={supplierId} onChange={setSupplierId} allowEmpty />
                </div>
              </div>
              <div>
                <Label htmlFor="expense-invoice">{t('رقم الفاتورة')}</Label>
                <input
                  id="expense-invoice"
                  className="input mt-1 w-full"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  data-testid="purchase-invoice-number"
                />
              </div>
              <div>
                <Label htmlFor="expense-tax">{t('الضريبة')}</Label>
                <input
                  id="expense-tax"
                  className="input mt-1 w-full"
                  inputMode="decimal"
                  dir="ltr"
                  value={taxAmount}
                  onChange={(e) => setTaxAmount(e.target.value)}
                  data-testid="purchase-tax-amount"
                />
              </div>
            </>
          ) : (
            <div>
              <Label htmlFor="expense-ref">{t('المرجع')}</Label>
              <input
                id="expense-ref"
                className="input mt-1 w-full"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
              />
            </div>
          )}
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
          <span className="text-sm font-medium text-slate-700">
            {isPurchaseInvoice ? t('المحتوى والسعر') : t('بنود المصروف')}
          </span>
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
                {isPurchaseInvoice ? (
                  <>
                    <th className="table-cell min-w-[180px]">{t('المحتوى')}</th>
                    <th className="table-cell w-40">{t('السعر')}</th>
                  </>
                ) : (
                  <>
                    <th className="table-cell min-w-[140px]">{t('التصنيف')}</th>
                    <th className="table-cell min-w-[180px]">{t('الوصف')}</th>
                    <th className="table-cell w-40">{t('المبلغ')}</th>
                  </>
                )}
                <th className="table-cell min-w-[140px]">{t('المستند')}</th>
                <th className="table-cell w-20">{t('حذف')}</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line, index) => (
                <tr key={line.key} className="table-row align-top">
                  <td className="table-cell text-slate-500">{index + 1}</td>
                  {isPurchaseInvoice ? (
                    <>
                      <td className="table-cell">
                        <input
                          className="input w-full"
                          value={line.description}
                          onChange={(e) => updateLine(line.key, { description: e.target.value })}
                          placeholder={t('المحتوى')}
                          maxLength={255}
                          data-testid={`purchase-item-description-${index}`}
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
                          data-testid={`purchase-item-amount-${index}`}
                        />
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="table-cell">
                        <input
                          className="input w-full"
                          value={line.category}
                          onChange={(e) => updateLine(line.key, { category: e.target.value })}
                          placeholder={t('التصنيف')}
                          maxLength={100}
                          data-testid={`normal-item-category-${index}`}
                        />
                      </td>
                      <td className="table-cell">
                        <input
                          className="input w-full"
                          value={line.description}
                          onChange={(e) => updateLine(line.key, { description: e.target.value })}
                          placeholder={t('وصف البند')}
                          maxLength={255}
                          data-testid={`normal-item-description-${index}`}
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
                          data-testid={`normal-item-amount-${index}`}
                        />
                      </td>
                    </>
                  )}
                  <td className="table-cell">
                    <LineFileInput
                      lineKey={line.key}
                      file={line.file}
                      index={index}
                      onPick={(file) => attachLineFile(line.key, file)}
                      onClear={() => updateLine(line.key, { file: null })}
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
                <td
                  className="table-cell font-semibold text-slate-800"
                  colSpan={isPurchaseInvoice ? 2 : 3}
                >
                  {t('الإجمالي')}
                </td>
                <td className="table-cell font-semibold text-slate-800" dir="ltr">
                  {formatInvoiceMoney(total)}
                </td>
                <td className="table-cell" colSpan={2} />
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
        <Button
          type="button"
          className="btn-primary"
          disabled={!canSubmit}
          onClick={confirm}
          data-testid="save-general-expense"
        >
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {t('حفظ المصروف')}
        </Button>
      </div>
    </div>
  )
}

function LineFileInput({
  lineKey,
  file,
  index,
  onPick,
  onClear,
}: {
  lineKey: string
  file: File | null
  index: number
  onPick: (file: File | undefined) => void
  onClear: () => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <div className="space-y-1">
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
        className="sr-only"
        data-testid={`line-file-${index}`}
        onChange={(event) => {
          onPick(event.target.files?.[0])
          if (inputRef.current) inputRef.current.value = ''
        }}
      />
      <button
        type="button"
        className="inline-flex items-center gap-1 text-sm text-navy-700 hover:text-navy-900"
        onClick={() => inputRef.current?.click()}
      >
        <Paperclip className="h-3.5 w-3.5" />
        {file ? t('تغيير المستند') : t('رفع مستند')}
      </button>
      {file ? (
        <p className="max-w-[160px] truncate text-xs text-slate-600" title={`${lineKey}:${file.name}`}>
          {file.name}
          <button type="button" className="ms-1 text-red-600" onClick={onClear}>
            {t('حذف')}
          </button>
        </p>
      ) : null}
    </div>
  )
}
