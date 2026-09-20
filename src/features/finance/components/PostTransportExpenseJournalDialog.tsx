import { useEffect, useMemo, useState } from 'react'
import { Loader2, Plus, Trash2 } from 'lucide-react'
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
import { SupplierSelect } from '@/features/suppliers/components/SupplierSelect'
import {
  getTransportExpenseTypeLabel,
  INTERNAL_TRANSPORT_EXPENSE_TYPES,
} from '@/features/transport/constants/transportExpense.constants'
import { formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import type {
  CreateFinanceVehicleTransportExpensePayload,
  FinanceTransportExpense,
  PostFinanceTransportExpenseJournalPayload,
} from '../types/financeTransportExpense.type'
import { ResourceOptionSelect } from '@/components/shared/ResourceOptionSelect'
import { todayIsoDate } from '../constants/finance.constants'
import { useCashBankAccounts } from '../hooks/useAccountsChart'
import type { FinanceAccount } from '../types/financeAccount.type'
import { t } from '@/i18n/t'

interface Props {
  expense: FinanceTransportExpense | null
  open: boolean
  submitting?: boolean
  createVehicle?: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (
    payload: PostFinanceTransportExpenseJournalPayload | CreateFinanceVehicleTransportExpensePayload
  ) => void
}

interface LineDraft {
  key: string
  description: string
  amount: string
}

const CLASSIFICATIONS = [
  ...INTERNAL_TRANSPORT_EXPENSE_TYPES,
  { value: 'carrier_purchase', label: 'تكلفة الناقل' },
]

function emptyLine(amount = ''): LineDraft {
  return {
    key: `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    description: '',
    amount,
  }
}

function accountLabel(account: FinanceAccount): string {
  return `${account.code} — ${account.name_ar || account.name_en || account.code}`
}

function postingChildren(header: FinanceAccount | null): FinanceAccount[] {
  return (header?.children ?? []).filter((child) => !child.is_header && child.is_active !== false)
}

export function PostTransportExpenseJournalDialog({
  expense,
  open,
  submitting = false,
  createVehicle = false,
  onOpenChange,
  onSubmit,
}: Props) {
  const { data: headers = [], isLoading: accountsLoading } = useCashBankAccounts(open)
  const [vehicleId, setVehicleId] = useState<number | null>(null)
  const [expenseDate, setExpenseDate] = useState(todayIsoDate)
  const [isPurchaseInvoice, setIsPurchaseInvoice] = useState(false)
  const [supplierId, setSupplierId] = useState<number | null>(null)
  const [invoiceNumber, setInvoiceNumber] = useState('')
  const [taxAmount, setTaxAmount] = useState('0')
  const [classification, setClassification] = useState('')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [items, setItems] = useState<LineDraft[]>([emptyLine()])
  const [headerId, setHeaderId] = useState<number | ''>('')
  const [accountId, setAccountId] = useState<number | ''>('')

  useEffect(() => {
    if (!open) return
    setIsPurchaseInvoice(false)
    setSupplierId(null)
    setInvoiceNumber('')
    setTaxAmount('0')
    setVehicleId(null)
    setExpenseDate(todayIsoDate())
    setClassification(createVehicle ? '' : expense?.expense_type || '')
    setDescription(createVehicle ? '' : expense?.notes?.trim() || '')
    setAmount(createVehicle ? '' : String(expense?.amount ?? ''))
    setItems([emptyLine(createVehicle ? '' : String(expense?.amount ?? ''))])
    setHeaderId('')
    setAccountId('')
  }, [open, expense, createVehicle])

  const selectedHeader = useMemo(
    () => headers.find((header) => header.id === headerId) ?? null,
    [headers, headerId]
  )
  const children = useMemo(() => postingChildren(selectedHeader), [selectedHeader])

  useEffect(() => {
    if (!open || headers.length === 0 || headerId !== '') return
    const first = headers[0]
    setHeaderId(first.id)
    const firstChild = postingChildren(first)[0]
    if (firstChild) setAccountId(firstChild.id)
  }, [open, headers, headerId])

  const parsedTax = Number(taxAmount)
  const taxOk = taxAmount.trim() === '' || (Number.isFinite(parsedTax) && parsedTax >= 0)
  const parsedAmount = Number(amount)
  const amountOk = Number.isFinite(parsedAmount) && parsedAmount >= 0.01
  const completedItems = items
    .map((item) => ({
      description: item.description.trim(),
      amount: Number(item.amount),
    }))
    .filter((item) => item.description !== '' && Number.isFinite(item.amount) && item.amount >= 0.01)
  const purchaseOk =
    supplierId != null &&
    supplierId > 0 &&
    invoiceNumber.trim() !== '' &&
    completedItems.length > 0
  const normalOk = classification.trim() !== '' && amountOk
  const payFromOk = typeof accountId === 'number' && accountId > 0
  const canSubmit =
    !submitting &&
    taxOk &&
    payFromOk &&
    (isPurchaseInvoice ? purchaseOk : normalOk) &&
    (createVehicle ? vehicleId != null && vehicleId > 0 && expenseDate.trim() !== '' : expense != null)

  const net = isPurchaseInvoice
    ? completedItems.reduce((sum, item) => sum + item.amount, 0)
    : amountOk
      ? parsedAmount
      : 0
  const tax = taxOk && taxAmount.trim() !== '' ? parsedTax : 0
  const gross = net + tax
  const paidFrom = children.find((child) => child.id === accountId)

  const close = () => {
    if (submitting) return
    onOpenChange(false)
  }

  const confirm = () => {
    if (!canSubmit || typeof accountId !== 'number') return
    const payload: PostFinanceTransportExpenseJournalPayload = {
      is_purchase_invoice: isPurchaseInvoice,
      supplier_id: isPurchaseInvoice ? supplierId : null,
      invoice_number: isPurchaseInvoice ? invoiceNumber.trim() : null,
      tax_amount: taxAmount.trim() === '' ? 0 : parsedTax,
      classification: isPurchaseInvoice ? null : classification.trim(),
      description: description.trim() || null,
      amount: isPurchaseInvoice ? net : parsedAmount,
      items: isPurchaseInvoice ? completedItems : undefined,
      account_id: accountId,
    }
    if (createVehicle && vehicleId != null) {
      onSubmit({
        ...payload,
        vehicle_id: vehicleId,
        expense_date: expenseDate,
      })
      return
    }
    onSubmit(payload)
  }

  const classifications = useMemo(() => {
    if (createVehicle) return [...INTERNAL_TRANSPORT_EXPENSE_TYPES]
    const current = expense?.expense_type?.trim()
    if (current && !CLASSIFICATIONS.some((item) => item.value === current)) {
      return [...CLASSIFICATIONS, { value: current, label: getTransportExpenseTypeLabel(current) }]
    }
    return CLASSIFICATIONS
  }, [createVehicle, expense?.expense_type])

  return (
    <Dialog open={open} onOpenChange={(next) => !submitting && onOpenChange(next)}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {createVehicle ? t('إضافة مصروف مركبة') : t('ترحيل المصروف')}
          </DialogTitle>
          <DialogDescription>
            {t('مدين 5210. اختر من أين دُفع المصروف.')}
          </DialogDescription>
        </DialogHeader>

        {(expense || createVehicle) && (
          <div className="space-y-3 text-sm">
            {createVehicle ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1" data-testid="vehicle-select-field">
                  <Label>{t('المركبة')}</Label>
                  <ResourceOptionSelect
                    resourcePath="transport-vehicles"
                    value={vehicleId}
                    onChange={setVehicleId}
                    emptyLabel={t('اختر المركبة')}
                    skipGlobalErrorHandler
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="vehicle-expense-date">{t('التاريخ')}</Label>
                  <input
                    id="vehicle-expense-date"
                    type="date"
                    className="input w-full"
                    dir="ltr"
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    data-testid="vehicle-expense-date"
                  />
                </div>
              </div>
            ) : expense ? (
              <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
                {getTransportExpenseTypeLabel(expense.expense_type)} ·{' '}
                {formatInvoiceMoney(expense.amount, expense.currency_code)} · 5210
              </p>
            ) : null}

            <div className="rounded-xl border border-slate-200 p-3">
              <p className="mb-2 text-sm font-medium text-slate-800">{t('دُفع من')}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="pay-header">{t('الصندوق أو البنك')}</Label>
                  <select
                    id="pay-header"
                    className="input w-full"
                    data-testid="pay-header"
                    value={headerId === '' ? '' : String(headerId)}
                    disabled={accountsLoading}
                    onChange={(e) => {
                      const next = e.target.value ? Number(e.target.value) : ''
                      setHeaderId(next)
                      const header = headers.find((item) => item.id === next) ?? null
                      const firstChild = postingChildren(header)[0]
                      setAccountId(firstChild?.id ?? '')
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
                <div className="space-y-1">
                  <Label htmlFor="pay-child">{t('حساب الدفع')}</Label>
                  <select
                    id="pay-child"
                    className="input w-full"
                    data-testid="pay-child"
                    value={accountId === '' ? '' : String(accountId)}
                    disabled={!selectedHeader || children.length === 0}
                    onChange={(e) => setAccountId(e.target.value ? Number(e.target.value) : '')}
                  >
                    <option value="">
                      {!selectedHeader ? t('اختر الصندوق أو البنك أولاً') : t('اختر حساب الترحيل')}
                    </option>
                    {children.map((child) => (
                      <option key={child.id} value={child.id}>
                        {accountLabel(child)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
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
                data-testid="purchase-invoice-yes"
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

            {isPurchaseInvoice ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1 sm:col-span-2">
                  <Label>{t('المورد')}</Label>
                  <SupplierSelect value={supplierId} onChange={setSupplierId} allowEmpty />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="purchase-invoice-number">{t('رقم الفاتورة')}</Label>
                  <input
                    id="purchase-invoice-number"
                    className="input w-full"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    data-testid="purchase-invoice-number"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="purchase-tax-amount">{t('الضريبة')}</Label>
                  <input
                    id="purchase-tax-amount"
                    className="input w-full"
                    inputMode="decimal"
                    dir="ltr"
                    value={taxAmount}
                    onChange={(e) => setTaxAmount(e.target.value)}
                    data-testid="purchase-tax-amount"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <div className="flex items-center justify-between">
                    <Label>{t('المحتوى والسعر')}</Label>
                    <button
                      type="button"
                      className="btn-ghost btn-sm"
                      onClick={() => setItems((current) => [...current, emptyLine()])}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {t('بند')}
                    </button>
                  </div>
                  {items.map((item, index) => (
                    <div key={item.key} className="grid grid-cols-[1fr_7rem_auto] gap-2">
                      <input
                        className="input"
                        placeholder={t('المحتوى')}
                        value={item.description}
                        data-testid={`purchase-item-description-${index}`}
                        onChange={(e) =>
                          setItems((current) =>
                            current.map((row) =>
                              row.key === item.key ? { ...row, description: e.target.value } : row
                            )
                          )
                        }
                      />
                      <input
                        className="input"
                        inputMode="decimal"
                        placeholder={t('السعر')}
                        dir="ltr"
                        value={item.amount}
                        data-testid={`purchase-item-amount-${index}`}
                        onChange={(e) =>
                          setItems((current) =>
                            current.map((row) =>
                              row.key === item.key ? { ...row, amount: e.target.value } : row
                            )
                          )
                        }
                      />
                      <button
                        type="button"
                        className="btn-ghost btn-sm"
                        disabled={items.length === 1}
                        onClick={() =>
                          setItems((current) => current.filter((row) => row.key !== item.key))
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="expense-classification">{t('التصنيف')}</Label>
                  <select
                    id="expense-classification"
                    className="input w-full"
                    value={classification}
                    onChange={(e) => setClassification(e.target.value)}
                    data-testid="expense-classification"
                  >
                    <option value="">{t('اختر التصنيف')}</option>
                    {classifications.map((option) => (
                      <option key={option.value} value={option.value}>
                        {t(option.label)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="expense-amount">{t('المبلغ')}</Label>
                  <input
                    id="expense-amount"
                    className="input w-full"
                    inputMode="decimal"
                    dir="ltr"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    data-testid="expense-amount"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="expense-description">{t('الوصف')}</Label>
                  <input
                    id="expense-description"
                    className="input w-full"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    data-testid="expense-description"
                  />
                </div>
              </div>
            )}

            <p className="text-xs text-slate-500">
              {t('الإجمالي')}: {formatInvoiceMoney(gross, expense?.currency_code ?? 'SAR')}
              {paidFrom ? ` · ${t('من')} ${accountLabel(paidFrom)}` : ''}
            </p>
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={close} disabled={submitting}>
            {t('إلغاء')}
          </Button>
          <Button type="button" onClick={confirm} disabled={!canSubmit} data-testid="confirm-post-journal">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : t('ترحيل')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
