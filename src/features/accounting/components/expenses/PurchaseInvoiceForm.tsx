import { useState } from 'react'
import { Loader2, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import { t } from '@/i18n/t'
import { TransportVehicleSelect } from '@/features/transport/components/shared/TransportVehicleSelect'
import { useAddPurchaseInvoice, useExpenseParties } from '../../hooks/useServiceExpenses'
import { usePurchasePaymentTerms } from '../../hooks/usePurchaseInvoices'
import type { PartyType, PaymentMethod, PurchaseInvoiceInput } from '../../types/serviceExpense.type'
import { AccountSelect } from './AccountSelect'
import { addDays, fieldErrors, fromCents, paymentTermsLabel, toCents, today } from './expenseFormUtils'
import { PAYMENT_SOURCE_KINDS } from '../../types/account.type'

interface Line {
  description: string
  quantity: string
  unit_price: string
}

interface PurchaseInvoiceFormProps {
  itemId: number
  /** purchase_tax_rate from the settings (shown before saving). */
  taxRate: number
  onDone: () => void
}

const EMPTY_LINE: Line = { description: '', quantity: '1', unit_price: '' }

/**
 * A new purchase invoice on the service (a real purchase invoice: never edited, changed later by notes):
 * general supplier or carrier, on credit or paid at once, items; VAT computed.
 */
export function PurchaseInvoiceForm({ itemId, taxRate, onDone }: PurchaseInvoiceFormProps) {
  const add = useAddPurchaseInvoice(itemId)
  const isPending = add.isPending

  const [date, setDate] = useState(today())
  const [partyType, setPartyType] = useState<PartyType>('supplier')
  const [partyId, setPartyId] = useState<number | null>(null)
  const [invoiceNumber, setInvoiceNumber] = useState('')
  const [invoiceDate, setInvoiceDate] = useState('')
  const [method, setMethod] = useState<PaymentMethod>('credit')
  const [cashAccountId, setCashAccountId] = useState<number | null>(null)
  const [taxable, setTaxable] = useState(true)
  const [description, setDescription] = useState('')
  const [vehicleId, setVehicleId] = useState<number | null>(null)
  const [dueDate, setDueDate] = useState('')
  const [dueTouched, setDueTouched] = useState(false)
  const [lines, setLines] = useState<Line[]>([EMPTY_LINE])
  const { data: terms } = usePurchasePaymentTerms(partyType, partyId, date, method === 'credit')
  const shownDue = dueTouched ? dueDate : terms ? addDays(date, terms.days) : ''
  const [errors, setErrors] = useState<Record<string, string>>({})
  const { data: parties = [], isLoading: partiesLoading } = useExpenseParties(partyType)

  const subtotal = lines.reduce((sum, line) => sum + Math.round((Number(line.quantity) || 0) * toCents(line.unit_price)), 0)
  const rate = taxable ? taxRate : 0
  const tax = Math.round((subtotal * rate) / 100)

  const setLine = (index: number, patch: Partial<Line>) =>
    setLines((current) => current.map((line, i) => (i === index ? { ...line, ...patch } : line)))

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!partyId) {
      setErrors({ party_id: partyType === 'carrier' ? t('اختر الناقل') : t('اختر المورد') })
      return
    }
    const data: PurchaseInvoiceInput = {
      expense_date: date,
      party_type: partyType,
      party_id: partyId,
      supplier_invoice_number: invoiceNumber.trim() || null,
      supplier_invoice_date: invoiceDate || null,
      payment_method: method,
      cash_account_id: method === 'cash' ? cashAccountId : null,
      due_date: method === 'credit' ? shownDue || null : null,
      vehicle_id: vehicleId,
      taxable,
      description: description.trim() || null,
      lines: lines.map((line) => ({ description: line.description.trim(), quantity: Number(line.quantity), unit_price: Number(line.unit_price) })),
    }
    const options = { onSuccess: onDone, onError: (error: unknown) => setErrors(fieldErrors(error)) }
    add.mutate(data, options)
  }

  const error = (field: string) => (errors[field] ? <p className="text-sm text-red-500">{errors[field]}</p> : null)

  return (
    <form onSubmit={submit} className="space-y-4" data-testid="purchase-invoice-form">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="pi-date">{t('تاريخ الفاتورة')} <span className="text-red-500">*</span></Label>
          <Input id="pi-date" type="date" max={today()} value={date} onChange={(event) => setDate(event.target.value)} />
          {error('expense_date')}
        </div>
        <div className="space-y-2">
          <Label>{t('جهة التوريد')} <span className="text-red-500">*</span></Label>
          <div className="flex gap-2">
            <select
              aria-label={t('نوع جهة التوريد')}
              className="input w-32"
              value={partyType}
              onChange={(event) => {
                setPartyType(event.target.value as PartyType)
                setPartyId(null)
              }}
            >
              <option value="supplier">{t('مورد عمومي')}</option>
              <option value="carrier">{t('ناقل')}</option>
            </select>
            <select
              aria-label={partyType === 'carrier' ? t('الناقل') : t('المورد')}
              className="input flex-1"
              value={partyId ?? ''}
              disabled={partiesLoading}
              onChange={(event) => setPartyId(event.target.value ? Number(event.target.value) : null)}
            >
              <option value="">{partyType === 'carrier' ? t('— اختر الناقل —') : t('— اختر المورد —')}</option>
              {parties.map((party) => (
                <option key={party.id} value={party.id}>{party.name}</option>
              ))}
            </select>
          </div>
          {error('party_id')}
        </div>
        <div className="space-y-2">
          <Label htmlFor="pi-number">{t('رقم فاتورة المورد')}</Label>
          <Input id="pi-number" value={invoiceNumber} onChange={(event) => setInvoiceNumber(event.target.value)} />
          {error('supplier_invoice_number')}
        </div>
        <div className="space-y-2">
          <Label htmlFor="pi-supplier-date">{t('تاريخ فاتورة المورد')}</Label>
          <Input id="pi-supplier-date" type="date" value={invoiceDate} onChange={(event) => setInvoiceDate(event.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>{t('طريقة الدفع')}</Label>
          <div className="flex gap-4 pt-2 text-sm">
            <label className="flex items-center gap-1.5">
              <input type="radio" name="pi-method" checked={method === 'credit'} onChange={() => setMethod('credit')} />
              {t('آجل (ذمم)')}
            </label>
            <label className="flex items-center gap-1.5">
              <input type="radio" name="pi-method" checked={method === 'cash'} onChange={() => setMethod('cash')} />
              {t('مدفوعة فوراً')}
            </label>
          </div>
        </div>
        {method === 'cash' ? (
          <div className="space-y-2">
            <Label htmlFor="pi-cash">{t('دُفعت من (خزينة / بنك / محفظة / جاري شريك)')} <span className="text-red-500">*</span></Label>
            <AccountSelect id="pi-cash" kinds={PAYMENT_SOURCE_KINDS} value={cashAccountId} onChange={setCashAccountId} />
            {error('cash_account_id')}
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="pi-due">{t('تاريخ الاستحقاق')}</Label>
            <Input
              id="pi-due"
              type="date"
              min={date}
              value={shownDue}
              onChange={(event) => {
                setDueTouched(true)
                setDueDate(event.target.value)
              }}
            />
            {terms ? <p className="text-xs text-slate-500" data-testid="pi-due-source">{paymentTermsLabel(terms.source, terms.days)}</p> : null}
            {error('due_date')}
          </div>
        )}
        <div className="space-y-2">
          <Label>{t('المركبة (اختياري)')}</Label>
          <TransportVehicleSelect value={vehicleId} onChange={(id) => setVehicleId(id)} activeOnly={false} placeholder={t('— بدون مركبة (أو مركبة الرحلة) —')} />
          {error('vehicle_id')}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>{t('البنود')}</Label>
          <Button type="button" variant="outline" size="sm" onClick={() => setLines((current) => [...current, EMPTY_LINE])}>
            <Plus className="h-4 w-4" />
            {t('بند')}
          </Button>
        </div>
        {lines.map((line, index) => (
          <div key={index} className="grid grid-cols-12 items-start gap-2">
            <Input
              aria-label={`${t('وصف البند')} ${index + 1}`}
              className="col-span-6"
              placeholder={t('الوصف')}
              value={line.description}
              onChange={(event) => setLine(index, { description: event.target.value })}
            />
            <NumberInput
              aria-label={`${t('الكمية')} ${index + 1}`}
              className="col-span-2"
              value={line.quantity}
              onValueChange={(value) => setLine(index, { quantity: value })}
            />
            <NumberInput
              aria-label={`${t('سعر الوحدة')} ${index + 1}`}
              className="col-span-3"
              value={line.unit_price}
              onValueChange={(value) => setLine(index, { unit_price: value })}
            />
            <button
              type="button"
              className="col-span-1 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
              disabled={lines.length === 1}
              onClick={() => setLines((current) => current.filter((_, i) => i !== index))}
              aria-label={`${t('حذف البند')} ${index + 1}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        {error('lines')}
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={taxable} onChange={(event) => setTaxable(event.target.checked)} />
        {t('خاضعة لضريبة القيمة المضافة')} ({rate}%)
      </label>

      <div className="space-y-2">
        <Label htmlFor="pi-description">{t('البيان')}</Label>
        <textarea id="pi-description" className="input min-h-[56px] w-full" value={description} onChange={(event) => setDescription(event.target.value)} />
      </div>

      <dl className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-sm" data-testid="pi-totals">
        <div><dt className="text-slate-500">{t('قبل الضريبة')}</dt><dd className="font-mono font-semibold" dir="ltr">{formatMoney(fromCents(subtotal))}</dd></div>
        <div><dt className="text-slate-500">{t('الضريبة')}</dt><dd className="font-mono font-semibold" dir="ltr">{formatMoney(fromCents(tax))}</dd></div>
        <div><dt className="text-slate-500">{t('الإجمالي')}</dt><dd className="font-mono font-bold text-slate-800" dir="ltr">{formatMoney(fromCents(subtotal + tax))}</dd></div>
      </dl>
      {error('total')}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>{t('إلغاء')}</Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : null}
          {t('حفظ الفاتورة')}
        </Button>
      </div>
    </form>
  )
}
