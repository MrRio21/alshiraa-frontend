import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, Loader2, Plus, Trash2, Truck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { localizedName } from '@/i18n/locale'
import { t } from '@/i18n/t'
import { useAuthStore } from '@/store/authStore'
import { PURCHASE_INVOICES_EDIT_TRIP_PRICE } from '../../constants/permissions'
import { usePurchaseInvoice, useSavePurchaseInvoice } from '../../hooks/usePurchaseInvoices'
import { useExpenseParties, useExpenseTaxSettings } from '../../hooks/useServiceExpenses'
import type { BillableTrip, PurchaseInvoice, PurchaseInvoiceInput } from '../../types/purchaseInvoice.type'
import type { PartyType, PaymentMethod } from '../../types/serviceExpense.type'
import { AccountSelect } from '../expenses/AccountSelect'
import { fieldErrors, fromCents, toCents, today } from '../expenses/expenseFormUtils'
import { LineLinkFields } from './LineLinkFields'
import { TripPickerDialog } from './TripPickerDialog'
import { PAYMENT_SOURCE_KINDS } from '../../types/account.type'

interface TripLine {
  tripId: number
  tripNumber: string
  shipment: string | null
  client: string | null
  route: string | null
  storedCost: string | null
  currentCost: string | null
  useCurrent: boolean
  price: string
  /** The price the line had when the invoice was opened (edit). */
  originalPrice: string | null
}

interface FreeLine {
  description: string
  quantity: string
  unitPrice: string
  expenseAccountId: number | null
  shipmentId: number | null
  shipmentLabel: string | null
  tripId: number | null
}

const EMPTY_FREE: FreeLine = { description: '', quantity: '1', unitPrice: '', expenseAccountId: null, shipmentId: null, shipmentLabel: null, tripId: null }

/** New carrier / supplier purchase invoice (?party=) or edit (/:invoiceId/edit). */
export function PurchaseInvoiceFormPage() {
  const params = useParams()
  const [searchParams] = useSearchParams()
  const editId = params.invoiceId ? Number(params.invoiceId) : null
  const { data: invoice, isLoading } = usePurchaseInvoice(editId)

  if (editId && (isLoading || !invoice)) {
    return (
      <TransportListPageLayout>
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
      </TransportListPageLayout>
    )
  }

  const party: PartyType = invoice?.party_type ?? (searchParams.get('party') === 'supplier' ? 'supplier' : 'carrier')
  return <PurchaseInvoiceForm key={invoice?.id ?? `new-${party}`} invoice={invoice ?? null} party={party} />
}

function tripLinesOf(invoice: PurchaseInvoice | null): TripLine[] {
  return (invoice?.lines ?? [])
    .filter((line) => line.transport_trip_id !== null)
    .map((line) => ({
      tripId: line.transport_trip_id as number,
      tripNumber: line.trip_number ?? `#${line.transport_trip_id}`,
      shipment: line.shipment?.transaction_number ?? null,
      client: null,
      route: null,
      storedCost: line.contract_cost,
      currentCost: null,
      useCurrent: false,
      price: line.unit_price ?? '',
      originalPrice: line.unit_price,
    }))
}

function freeLinesOf(invoice: PurchaseInvoice | null): FreeLine[] {
  if (!invoice?.lines?.length) return [EMPTY_FREE]
  return invoice.lines.map((line) => ({
    description: line.description,
    quantity: String(Number(line.quantity)),
    unitPrice: line.unit_price ?? '',
    expenseAccountId: line.expense_account?.id ?? null,
    shipmentId: line.shipment?.id ?? null,
    shipmentLabel: line.shipment?.transaction_number ?? null,
    tripId: line.transport_trip_id,
  }))
}

function PurchaseInvoiceForm({ invoice, party }: { invoice: PurchaseInvoice | null; party: PartyType }) {
  const navigate = useNavigate()
  const canEditTripPrice = useAuthStore((state) => state.hasPermission(PURCHASE_INVOICES_EDIT_TRIP_PRICE))
  const save = useSavePurchaseInvoice(invoice?.id ?? null)
  const { data: parties = [], isLoading: partiesLoading } = useExpenseParties(party, !invoice)
  const { data: taxSettings } = useExpenseTaxSettings()

  const [partyId, setPartyId] = useState<number | null>(invoice?.party_id ?? null)
  const [date, setDate] = useState(invoice?.invoice_date ?? today())
  const [method, setMethod] = useState<PaymentMethod>(invoice?.payment_method ?? 'credit')
  const [cashAccountId, setCashAccountId] = useState<number | null>(invoice?.cash_account?.id ?? null)
  const [supplierNumber, setSupplierNumber] = useState(invoice?.supplier_invoice_number ?? '')
  const [supplierDate, setSupplierDate] = useState(invoice?.supplier_invoice_date ?? '')
  const [taxable, setTaxable] = useState(invoice?.taxable ?? true)
  const [description, setDescription] = useState(invoice?.description ?? '')
  const [tripLines, setTripLines] = useState<TripLine[]>(() => (party === 'carrier' ? tripLinesOf(invoice) : []))
  const [freeLines, setFreeLines] = useState<FreeLine[]>(() => (party === 'supplier' ? freeLinesOf(invoice) : []))
  const [picking, setPicking] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const subtotal =
    party === 'carrier'
      ? tripLines.reduce((sum, line) => sum + toCents(line.price), 0)
      : freeLines.reduce((sum, line) => sum + Math.round((Number(line.quantity) || 0) * toCents(line.unitPrice)), 0)
  const rate = taxable ? (invoice ? Number(invoice.tax_rate) : taxSettings?.purchase_tax_rate ?? 0) : 0
  const tax = Math.round((subtotal * rate) / 100)

  const addTrips = (trips: BillableTrip[]) =>
    setTripLines((current) => [
      ...current,
      ...trips.map((trip) => ({
        tripId: trip.id,
        tripNumber: trip.trip_number,
        shipment: trip.shipment?.transaction_number ?? null,
        client: trip.shipment?.client ? localizedName(trip.shipment.client) : null,
        route: `${trip.from ?? '—'} ← ${trip.to ?? '—'}`,
        storedCost: trip.stored_cost,
        currentCost: trip.cost_changed ? trip.current_cost : null,
        useCurrent: false,
        price: trip.stored_cost ?? '',
        originalPrice: null,
      })),
    ])

  const setTripLine = (index: number, patch: Partial<TripLine>) =>
    setTripLines((current) => current.map((line, i) => (i === index ? { ...line, ...patch } : line)))
  const setFreeLine = (index: number, patch: Partial<FreeLine>) =>
    setFreeLines((current) => current.map((line, i) => (i === index ? { ...line, ...patch } : line)))

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const missing: Record<string, string> = {}
    if (!partyId) missing.party_id = party === 'carrier' ? t('اختر الناقل') : t('اختر المورد')
    if (method === 'cash' && !cashAccountId) missing.cash_account_id = t('اختر الخزينة أو البنك')
    if (party === 'carrier' && tripLines.length === 0) missing.lines = t('اختر رحلة واحدة على الأقل')
    if (party === 'supplier' && freeLines.some((line) => !line.description.trim() || !line.expenseAccountId || !(Number(line.quantity) > 0))) {
      missing.lines = t('أكمل بيانات البنود (الوصف والكمية وحساب الصرف)')
    }
    if (Object.keys(missing).length) {
      setErrors(missing)
      return
    }

    const data: PurchaseInvoiceInput = {
      ...(invoice ? {} : { party_type: party, party_id: partyId as number }),
      invoice_date: date,
      payment_method: method,
      cash_account_id: method === 'cash' ? cashAccountId : null,
      supplier_invoice_number: supplierNumber.trim() || null,
      supplier_invoice_date: supplierDate || null,
      taxable,
      description: description.trim() || null,
      lines:
        party === 'carrier'
          ? tripLines.map((line) => {
              const base = line.useCurrent && line.currentCost ? line.currentCost : line.storedCost
              const changed = line.price !== '' && Number(line.price) !== Number(base ?? NaN)
              return {
                transport_trip_id: line.tripId,
                use_current_price: line.useCurrent,
                unit_price: changed || base === null ? Number(line.price) : null,
              }
            })
          : freeLines.map((line) => ({
              description: line.description.trim(),
              quantity: Number(line.quantity),
              unit_price: Number(line.unitPrice || 0),
              expense_account_id: line.expenseAccountId as number,
              shipment_id: line.shipmentId,
              transport_trip_id: line.tripId,
            })),
    }
    save.mutate(data, {
      onSuccess: () => navigate('/accounting/purchase-invoices'),
      onError: (error: unknown) => setErrors(fieldErrors(error)),
    })
  }

  const lineErrors = Object.entries(errors).filter(([field]) => field.startsWith('lines'))
  const error = (field: string) => (errors[field] ? <p className="text-sm text-red-500">{errors[field]}</p> : null)

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div className="space-y-1">
        <Link to="/accounting/purchase-invoices" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-700">
          <ArrowRight className="h-4 w-4" />
          {t('فواتير المشتريات')}
        </Link>
        <h1 className="text-xl font-bold text-slate-800">
          {invoice ? `${t('تعديل')} ${invoice.number}` : party === 'carrier' ? t('فاتورة مشتريات ناقل') : t('فاتورة مشتريات مورد عمومي')}
        </h1>
      </div>

      <form onSubmit={submit} className="space-y-5 rounded-xl border border-slate-200 bg-white p-5" data-testid="purchase-invoice-form">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="pi-party">{party === 'carrier' ? t('الناقل') : t('المورد العمومي')} <span className="text-red-500">*</span></Label>
            {invoice ? (
              <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm font-medium">{invoice.party ? localizedName(invoice.party) : '—'}</p>
            ) : (
              <select
                id="pi-party"
                className="input w-full"
                value={partyId ?? ''}
                disabled={partiesLoading}
                onChange={(event) => {
                  setPartyId(event.target.value ? Number(event.target.value) : null)
                  setTripLines([])
                }}
              >
                <option value="">{t('— اختر —')}</option>
                {parties.map((option) => (
                  <option key={option.id} value={option.id}>{option.name}</option>
                ))}
              </select>
            )}
            {error('party_id')}
          </div>
          <div className="space-y-2">
            <Label htmlFor="pi-date">{t('تاريخ الفاتورة')} <span className="text-red-500">*</span></Label>
            <Input id="pi-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            {error('invoice_date')}
          </div>
          <div className="space-y-2">
            <Label htmlFor="pi-method">{t('طريقة الدفع')}</Label>
            <select id="pi-method" className="input w-full" value={method} onChange={(event) => setMethod(event.target.value as PaymentMethod)}>
              <option value="credit">{t('آجل (ذمم)')}</option>
              <option value="cash">{t('نقداً')}</option>
            </select>
          </div>
          {method === 'cash' ? (
            <div className="space-y-2">
              <Label htmlFor="pi-cash">{t('صُرف من')} <span className="text-red-500">*</span></Label>
              <AccountSelect id="pi-cash" kinds={PAYMENT_SOURCE_KINDS} value={cashAccountId} onChange={setCashAccountId} />
              {error('cash_account_id')}
            </div>
          ) : null}
          <div className="space-y-2">
            <Label htmlFor="pi-sup-number">{t('رقم فاتورة المورد')}</Label>
            <Input id="pi-sup-number" value={supplierNumber} onChange={(event) => setSupplierNumber(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pi-sup-date">{t('تاريخ فاتورة المورد')}</Label>
            <Input id="pi-sup-date" type="date" value={supplierDate} onChange={(event) => setSupplierDate(event.target.value)} />
          </div>
        </div>

        {party === 'carrier' ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-slate-800">{t('الرحلات')}</h2>
              <Button type="button" variant="outline" disabled={!partyId} onClick={() => setPicking(true)}>
                <Truck className="ms-1 h-4 w-4" />
                {t('اختيار الرحلات')}
              </Button>
            </div>
            {tripLines.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-sm text-slate-500">
                {partyId ? t('اختر رحلات الناقل لإضافتها كبنود') : t('اختر الناقل أولاً')}
              </p>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500">
                  <tr>
                    <th className="p-2 text-start">{t('الرحلة')}</th>
                    <th className="p-2 text-start">{t('الشحنة')}</th>
                    <th className="p-2 text-start">{t('سعر العقد')}</th>
                    <th className="p-2 text-start">{t('السعر')}</th>
                    <th className="p-2" />
                  </tr>
                </thead>
                <tbody>
                  {tripLines.map((line, index) => (
                    <tr key={line.tripId} className="border-t border-slate-100 align-top">
                      <td className="p-2 font-mono">
                        {line.tripNumber}
                        {line.route ? <span className="block font-sans text-xs text-slate-500">{line.route}</span> : null}
                      </td>
                      <td className="p-2">
                        <span className="font-mono">{line.shipment ?? '—'}</span>
                        {line.client ? <span className="block text-xs text-slate-500">{line.client}</span> : null}
                      </td>
                      <td className="p-2" dir="ltr">
                        <span className="font-mono">{line.storedCost === null ? '—' : formatMoney(line.storedCost)}</span>
                        {line.currentCost ? (
                          <div className="mt-1 rounded bg-amber-50 p-1.5 text-[11px] text-amber-800" dir="rtl">
                            {t('سعر العقد الحالي')} {formatMoney(line.currentCost)}
                            <div className="mt-1 flex gap-2">
                              <label className="flex items-center gap-1">
                                <input
                                  type="radio"
                                  name={`price-${line.tripId}`}
                                  checked={!line.useCurrent}
                                  onChange={() => setTripLine(index, { useCurrent: false, price: line.storedCost ?? '' })}
                                />
                                {t('القديم')}
                              </label>
                              <label className="flex items-center gap-1">
                                <input
                                  type="radio"
                                  name={`price-${line.tripId}`}
                                  checked={line.useCurrent}
                                  onChange={() => setTripLine(index, { useCurrent: true, price: line.currentCost ?? '' })}
                                />
                                {t('الجديد')}
                              </label>
                            </div>
                          </div>
                        ) : null}
                      </td>
                      <td className="p-2">
                        {canEditTripPrice || line.storedCost === null ? (
                          <NumberInput aria-label={`${t('السعر')} ${line.tripNumber}`} value={line.price} onValueChange={(value) => setTripLine(index, { price: value })} />
                        ) : (
                          <span dir="ltr" className="font-mono font-semibold">{line.price === '' ? '—' : formatMoney(line.price)}</span>
                        )}
                      </td>
                      <td className="p-2">
                        <button
                          type="button"
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          aria-label={`${t('حذف')} ${line.tripNumber}`}
                          onClick={() => setTripLines((current) => current.filter((_, i) => i !== index))}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-slate-800">{t('البنود')}</h2>
              <Button type="button" variant="outline" onClick={() => setFreeLines((current) => [...current, EMPTY_FREE])}>
                <Plus className="ms-1 h-4 w-4" />
                {t('بند')}
              </Button>
            </div>
            {freeLines.map((line, index) => (
              <div key={index} className="space-y-2 rounded-lg border border-slate-200 p-3">
                <div className="grid grid-cols-1 gap-2 md:grid-cols-12">
                  <Input className="md:col-span-4" aria-label={t('الوصف')} placeholder={t('الوصف')} value={line.description} onChange={(event) => setFreeLine(index, { description: event.target.value })} />
                  <NumberInput className="md:col-span-2" aria-label={t('الكمية')} value={line.quantity} onValueChange={(value) => setFreeLine(index, { quantity: value })} />
                  <NumberInput className="md:col-span-2" aria-label={t('سعر الوحدة')} value={line.unitPrice} onValueChange={(value) => setFreeLine(index, { unitPrice: value })} />
                  <div className="md:col-span-3">
                    <AccountSelect id={`pi-line-account-${index}`} kinds={['expense']} value={line.expenseAccountId} onChange={(id) => setFreeLine(index, { expenseAccountId: id })} placeholder={t('— حساب الصرف —')} />
                  </div>
                  <button
                    type="button"
                    className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 md:col-span-1"
                    aria-label={`${t('حذف البند')} ${index + 1}`}
                    disabled={freeLines.length === 1}
                    onClick={() => setFreeLines((current) => current.filter((_, i) => i !== index))}
                  >
                    <Trash2 className="mx-auto h-4 w-4" />
                  </button>
                </div>
                <LineLinkFields
                  shipmentId={line.shipmentId}
                  shipmentLabel={line.shipmentLabel}
                  tripId={line.tripId}
                  onChange={(link) => setFreeLine(index, link)}
                />
              </div>
            ))}
          </div>
        )}
        {error('lines')}
        {lineErrors.filter(([field]) => field !== 'lines').map(([field, message]) => (
          <p key={field} className="text-sm text-red-500">{message}</p>
        ))}

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="pi-description">{t('البيان')}</Label>
            <textarea id="pi-description" className="input min-h-[56px] w-full" value={description} onChange={(event) => setDescription(event.target.value)} />
          </div>
          <div className="space-y-1 rounded-lg bg-slate-50 p-3 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={taxable} onChange={(event) => setTaxable(event.target.checked)} />
              {t('خاضعة للضريبة')} ({rate}%)
            </label>
            <p className="flex justify-between"><span>{t('الإجمالي قبل الضريبة')}</span><span dir="ltr" className="font-mono">{formatMoney(fromCents(subtotal))}</span></p>
            <p className="flex justify-between"><span>{t('الضريبة')}</span><span dir="ltr" className="font-mono">{formatMoney(fromCents(tax))}</span></p>
            <p className="flex justify-between font-semibold"><span>{t('الإجمالي')}</span><span dir="ltr" className="font-mono" data-testid="pi-total">{formatMoney(fromCents(subtotal + tax))}</span></p>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => navigate('/accounting/purchase-invoices')}>{t('إلغاء')}</Button>
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : null}
            {t('حفظ الفاتورة')}
          </Button>
        </div>
      </form>

      {party === 'carrier' && partyId ? (
        <TripPickerDialog
          open={picking}
          carrierId={partyId}
          excludeIds={tripLines.map((line) => line.tripId)}
          onClose={() => setPicking(false)}
          onPick={addTrips}
        />
      ) : null}
    </TransportListPageLayout>
  )
}
