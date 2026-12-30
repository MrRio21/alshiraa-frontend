import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, FileText, Loader2, Plus, Trash2, Truck } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { FieldInput } from '@/components/ui/field-input'
import { SelectField } from '@/components/ui/select-field'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { formatAmount } from '../shared/formatAmount'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { TransportVehicleSelect } from '@/features/transport/components/shared/TransportVehicleSelect'
import { localizedName } from '@/i18n/locale'
import { t } from '@/i18n/t'
import { useAuthStore } from '@/store/authStore'
import { FIXED_ASSETS_INDEX, PURCHASE_INVOICES_EDIT_TRIP_PRICE } from '../../constants/permissions'
import { useFixedAssetCategories } from '../../hooks/useFixedAssets'
import { usePurchasePaymentTerms, useSavePurchaseInvoice } from '../../hooks/usePurchaseInvoices'
import { useExpenseParties, useExpenseTaxSettings } from '../../hooks/useServiceExpenses'
import type { BillableTrip, PurchaseInvoiceInput } from '../../types/purchaseInvoice.type'
import type { PartyType, PaymentMethod } from '../../types/serviceExpense.type'
import { PURCHASE_SIDES } from '../../constants/documentSides'
import type { InvoiceSide } from '../../constants/invoiceSides'
import { useYardAccountingOptions, useYardChoice } from '../../hooks/useYardAccounting'
import { CashAccountField, YardAccountSelect, YardField } from '../yard-accounts/YardFields'
import { AccountSelect } from '../expenses/AccountSelect'
import { addDays, fieldErrors, fromCents, paymentTermsLabel, toCents, today } from '../expenses/expenseFormUtils'
import { LineLinkFields } from './LineLinkFields'
import { TripPickerDialog } from './TripPickerDialog'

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
}

interface FreeLine {
  description: string
  quantity: string
  unitPrice: string
  expenseAccountId: number | null
  shipmentId: number | null
  shipmentLabel: string | null
  tripId: number | null
  vehicleId: number | null
  /** The line buys a fixed asset of this category (debits its cost account, not an expense). */
  assetCategoryId: number | null
  assetLife: string
  assetSalvage: string
  assetInService: string
}

const EMPTY_FREE: FreeLine = {
  description: '', quantity: '1', unitPrice: '', expenseAccountId: null, shipmentId: null, shipmentLabel: null, tripId: null, vehicleId: null,
  assetCategoryId: null, assetLife: '', assetSalvage: '', assetInService: '',
}

/** New carrier / supplier purchase invoice (?party=); the yards (`side`) buy from suppliers only. Issued invoices are never edited: changes go through notes. */
export function PurchaseInvoiceFormPage({ side = 'transport' }: { side?: InvoiceSide }) {
  const [searchParams] = useSearchParams()
  const party: PartyType = side === 'yards' || searchParams.get('party') === 'supplier' ? 'supplier' : 'carrier'
  return <PurchaseInvoiceForm key={`new-${party}`} side={side} party={party} />
}

function PurchaseInvoiceForm({ side, party }: { side: InvoiceSide; party: PartyType }) {
  const navigate = useNavigate()
  const yards = side === 'yards'
  const list = PURCHASE_SIDES[side].path
  const { data: yardOptions, isLoading: yardOptionsLoading } = useYardAccountingOptions(yards)
  const [yardId, setYardId] = useYardChoice(yards)
  const canEditTripPrice = useAuthStore((state) => state.hasPermission(PURCHASE_INVOICES_EDIT_TRIP_PRICE))
  const canBuyAssets = useAuthStore((state) => state.hasPermission(FIXED_ASSETS_INDEX)) && party === 'supplier' && !yards
  const { data: categories } = useFixedAssetCategories(canBuyAssets)
  const save = useSavePurchaseInvoice(side)
  const { data: companyParties = [], isLoading: companyPartiesLoading } = useExpenseParties(party, !yards)
  const parties = yards ? (yardOptions?.suppliers ?? []).map((supplier) => ({ id: supplier.id, name: localizedName(supplier) })) : companyParties
  const partiesLoading = yards ? yardOptionsLoading : companyPartiesLoading
  const { data: companyTax } = useExpenseTaxSettings(!yards)
  const taxSettings = yards ? yardOptions : companyTax

  const [partyId, setPartyId] = useState<number | null>(null)
  const [date, setDate] = useState(today())
  const [method, setMethod] = useState<PaymentMethod>('credit')
  const [cashAccountId, setCashAccountId] = useState<number | null>(null)
  const [supplierNumber, setSupplierNumber] = useState('')
  const [supplierDate, setSupplierDate] = useState('')
  const [taxable, setTaxable] = useState(true)
  const [description, setDescription] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [dueTouched, setDueTouched] = useState(false)
  const { data: terms } = usePurchasePaymentTerms(party, partyId, date, method === 'credit', side)
  const suggestedDue = terms ? addDays(date, terms.days) : ''
  const shownDue = dueTouched ? dueDate : suggestedDue
  const [tripLines, setTripLines] = useState<TripLine[]>([])
  const [freeLines, setFreeLines] = useState<FreeLine[]>(() => (party === 'supplier' ? [EMPTY_FREE] : []))
  const [picking, setPicking] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const subtotal =
    party === 'carrier'
      ? tripLines.reduce((sum, line) => sum + toCents(line.price), 0)
      : freeLines.reduce((sum, line) => sum + Math.round((Number(line.quantity) || 0) * toCents(line.unitPrice)), 0)
  const rate = taxable ? taxSettings?.purchase_tax_rate ?? 0 : 0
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
      })),
    ])

  const setTripLine = (index: number, patch: Partial<TripLine>) =>
    setTripLines((current) => current.map((line, i) => (i === index ? { ...line, ...patch } : line)))
  const setFreeLine = (index: number, patch: Partial<FreeLine>) =>
    setFreeLines((current) => current.map((line, i) => (i === index ? { ...line, ...patch } : line)))

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const missing: Record<string, string> = {}
    if (yards && !yardId) missing.yard_id = t('اختر الساحة')
    if (!partyId) missing.party_id = party === 'carrier' ? t('اختر الناقل') : t('اختر المورد')
    if (method === 'cash' && !cashAccountId) missing.cash_account_id = t('اختر الخزينة أو البنك')
    if (party === 'carrier' && tripLines.length === 0) missing.lines = t('اختر رحلة واحدة على الأقل')
    if (party === 'supplier' && freeLines.some((line) => !line.description.trim() || (!line.expenseAccountId && !line.assetCategoryId) || !(Number(line.quantity) > 0))) {
      missing.lines = t('أكمل بيانات البنود (الوصف والكمية وحساب الصرف)')
    }
    if (Object.keys(missing).length) {
      setErrors(missing)
      return
    }

    const data: PurchaseInvoiceInput = {
      yard_id: yardId ?? undefined,
      party_type: party,
      party_id: partyId as number,
      invoice_date: date,
      payment_method: method,
      due_date: method === 'credit' ? shownDue || null : null,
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
              expense_account_id: line.assetCategoryId ? null : (line.expenseAccountId as number),
              shipment_id: line.shipmentId,
              transport_trip_id: line.tripId,
              vehicle_id: line.vehicleId,
              asset: line.assetCategoryId
                ? {
                    fixed_asset_category_id: line.assetCategoryId,
                    name: line.description.trim(),
                    in_service_date: line.assetInService || null,
                    useful_life_months: line.assetLife ? Number(line.assetLife) : null,
                    salvage_value: line.assetSalvage ? Number(line.assetSalvage) : null,
                  }
                : null,
            })),
    }
    save.mutate(data, {
      onSuccess: () => navigate(list),
      onError: (error: unknown) => setErrors(fieldErrors(error)),
    })
  }

  const lineErrors = Object.entries(errors).filter(([field]) => field.startsWith('lines'))
  const error = (field: string) => (errors[field] ? <p className="text-sm text-red-500">{errors[field]}</p> : null)

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="space-y-1">
        <Link to={list} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-700">
          <ArrowRight className="h-4 w-4 ltr:rotate-180" />
          {yards ? t('فواتير موردي الساحات') : t('فواتير المشتريات')}
        </Link>
        <div className="flex items-center gap-3">
          <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', party === 'carrier' ? 'bg-sky-50 text-sky-700' : 'bg-violet-50 text-violet-700')}>
            {party === 'carrier' ? <Truck className="h-5 w-5" aria-hidden /> : <FileText className="h-5 w-5" aria-hidden />}
          </span>
          <div>
            <h1 className="text-xl font-bold text-slate-800">
              {yards ? t('فاتورة مورد للساحة') : party === 'carrier' ? t('فاتورة مشتريات ناقل') : t('فاتورة مشتريات مورد عمومي')}
            </h1>
            <p className="text-sm text-slate-500">
              {yards ? t('مصروف على الساحة من مورد، بفاتورة وضريبة؛ آجلة على موردي الساحات أو مدفوعة فوراً') : party === 'carrier' ? t('تكلفة رحلات الناقل بسعر العقد؛ آجلة على ذمم الناقلين أو مدفوعة فوراً') : t('مشتريات من مورد عمومي: مصروف أو أصل ثابت، آجلة أو مدفوعة فوراً')}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={submit} className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start" data-testid="purchase-invoice-form">
        {/* who is paid and for what, on the wide side */}
        <div className="min-w-0 space-y-4">
          <section className={cn('rounded-xl border border-slate-200 bg-white p-4', yards ? 'grid grid-cols-1 gap-3 md:grid-cols-2' : 'space-y-3')}>
            {yards ? <YardField id="pi-yard" value={yardId} onChange={setYardId} error={errors.yard_id} /> : null}
            <div className="space-y-2">
              <Label htmlFor="pi-party">{party === 'carrier' ? t('الناقل') : t('المورد العمومي')} <span className="text-red-500">*</span></Label>
              <SelectField
                id="pi-party"
                allowEmpty
                placeholder={t('— اختر —')}
                options={parties.map((option) => ({ value: option.id, label: option.name }))}
                value={partyId}
                loading={partiesLoading}
                disabled={partiesLoading}
                onChange={(next) => {
                  setPartyId(next)
                  setTripLines([])
                }}
              />
              {error('party_id') ?? error('supplier_id')}
            </div>
          </section>

          <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            {party === 'carrier' ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 font-semibold text-slate-800">
                    {t('الرحلات')}
                    {tripLines.length > 0 ? <span className="rounded-full bg-navy-50 px-2 py-0.5 text-xs font-medium text-navy-700">{tripLines.length}</span> : null}
                  </h2>
                  <Button type="button" variant="outline" disabled={!partyId} onClick={() => setPicking(true)}>
                    <Truck className="ms-1 h-4 w-4" />
                    {t('اختيار الرحلات')}
                  </Button>
                </div>
                {tripLines.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm">
                      <Truck className="h-5 w-5" aria-hidden />
                    </span>
                    <p className="text-sm text-slate-500">{partyId ? t('اختر رحلات الناقل لإضافتها كبنود') : t('اختر الناقل أولاً')}</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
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
                        <tr key={line.tripId} className="border-t border-slate-100 align-middle">
                          <td className="p-2 font-mono">
                            {line.tripNumber}
                            {line.route ? <span className="block font-sans text-xs text-slate-500">{line.route}</span> : null}
                          </td>
                          <td className="p-2">
                            <span className="font-mono">{line.shipment ?? '—'}</span>
                            {line.client ? <span className="block text-xs text-slate-500">{line.client}</span> : null}
                          </td>
                          <td className="p-2" dir="ltr">
                            <span className="font-mono">{line.storedCost === null ? '—' : formatAmount(line.storedCost)}</span>
                            {line.currentCost ? (
                              <div className="mt-1 rounded bg-amber-50 p-1.5 text-[11px] text-amber-800" dir="rtl">
                                {t('سعر العقد الحالي')} {formatAmount(line.currentCost)}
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
                              <span dir="ltr" className="font-mono font-semibold">{line.price === '' ? '—' : formatAmount(line.price)}</span>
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
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 font-semibold text-slate-800">
                    {t('البنود')}
                    <span className="rounded-full bg-navy-50 px-2 py-0.5 text-xs font-medium text-navy-700">{freeLines.length}</span>
                  </h2>
                  <Button type="button" variant="outline" onClick={() => setFreeLines((current) => [...current, EMPTY_FREE])}>
                    <Plus className="ms-1 h-4 w-4" />
                    {t('بند')}
                  </Button>
                </div>
                {freeLines.map((line, index) => (
                  <div key={index} className="space-y-2 rounded-lg border border-slate-200 p-3">
                    <div className="grid grid-cols-1 gap-2 md:grid-cols-12">
                      <FieldInput className="md:col-span-4" aria-label={t('الوصف')} placeholder={t('الوصف')} value={line.description} onChange={(event) => setFreeLine(index, { description: event.target.value })} />
                      <NumberInput className="md:col-span-2" aria-label={t('الكمية')} value={line.quantity} onValueChange={(value) => setFreeLine(index, { quantity: value })} />
                      <NumberInput className="md:col-span-2" aria-label={t('سعر الوحدة')} value={line.unitPrice} onValueChange={(value) => setFreeLine(index, { unitPrice: value })} />
                      <div className="md:col-span-3">
                        {line.assetCategoryId ? (
                          <SelectField
                            allowEmpty={false}
                            aria-label={`${t('فئة الأصل')} ${index + 1}`}
                            options={(categories ?? []).filter((category) => category.is_active).map((category) => ({ value: category.id, label: localizedName(category) }))}
                            value={line.assetCategoryId}
                            onChange={(next) => {
                              if (next) setFreeLine(index, { assetCategoryId: next })
                            }}
                          />
                        ) : yards ? (
                          <YardAccountSelect id={`pi-line-account-${index}`} of="expense" value={line.expenseAccountId} onChange={(id) => setFreeLine(index, { expenseAccountId: id })} placeholder={t('— حساب الصرف —')} />
                        ) : (
                          <AccountSelect id={`pi-line-account-${index}`} kinds={['expense']} value={line.expenseAccountId} onChange={(id) => setFreeLine(index, { expenseAccountId: id })} placeholder={t('— حساب الصرف —')} />
                        )}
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
                    {yards ? null : (
                    <LineLinkFields
                      shipmentId={line.shipmentId}
                      shipmentLabel={line.shipmentLabel}
                      tripId={line.tripId}
                      onChange={(link) => setFreeLine(index, link)}
                    />
                    )}
                    {canBuyAssets ? (
                      <div className="space-y-2 rounded-md bg-slate-50 p-2">
                        <label className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={line.assetCategoryId !== null}
                            onChange={(event) => {
                              const first = (categories ?? []).find((category) => category.is_active)
                              setFreeLine(index, { assetCategoryId: event.target.checked ? (first?.id ?? null) : null })
                            }}
                          />
                          {t('هذا البند أصل ثابت (مركبة / أثاث / أجهزة) — يُسجل على حساب الأصل ويُهلَك شهرياً')}
                        </label>
                        {line.assetCategoryId ? (
                          <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
                            <div className="space-y-1">
                              <Label className="text-xs text-slate-500">{t('بداية الاستخدام')}</Label>
                              <FieldInput type="date" aria-label={`${t('بداية الاستخدام')} ${index + 1}`} value={line.assetInService} placeholder={date} onChange={(event) => setFreeLine(index, { assetInService: event.target.value })} />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs text-slate-500">{t('العمر الإنتاجي (بالأشهر)')}</Label>
                              <NumberInput
                                aria-label={`${t('العمر الإنتاجي (بالأشهر)')} ${index + 1}`}
                                value={line.assetLife}
                                placeholder={String(categories?.find((category) => category.id === line.assetCategoryId)?.useful_life_months ?? '')}
                                onValueChange={(value) => setFreeLine(index, { assetLife: value })}
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs text-slate-500">{t('القيمة المتبقية في نهاية العمر (اختياري)')}</Label>
                              <NumberInput aria-label={`${t('القيمة المتبقية')} ${index + 1}`} value={line.assetSalvage} placeholder="0" onValueChange={(value) => setFreeLine(index, { assetSalvage: value })} />
                            </div>
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                    {yards ? null : (
                    <div className="max-w-sm space-y-1">
                      <Label className="text-xs text-slate-500">{t('المركبة (اختياري)')}</Label>
                      <TransportVehicleSelect
                        value={line.vehicleId}
                        onChange={(id) => setFreeLine(index, { vehicleId: id })}
                        activeOnly={false}
                        placeholder={t('— بدون مركبة (أو مركبة الرحلة) —')}
                      />
                    </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            {error('lines')}
            {lineErrors.filter(([field]) => field !== 'lines').map(([field, message]) => (
              <p key={field} className="text-sm text-red-500">{message}</p>
            ))}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="space-y-2">
              <Label htmlFor="pi-description">{t('البيان')}</Label>
              <textarea id="pi-description" className="input min-h-[56px] w-full" value={description} onChange={(event) => setDescription(event.target.value)} />
            </div>
          </section>
        </div>

        {/* the invoice's terms and total, beside the lines on wide screens */}
        <aside className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 xl:sticky xl:top-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-1">
            <div className="space-y-2">
              <Label htmlFor="pi-date">{t('تاريخ الفاتورة')} <span className="text-red-500">*</span></Label>
              <FieldInput id="pi-date" type="date" max={today()} value={date} onChange={(event) => setDate(event.target.value)} />
              {error('invoice_date')}
            </div>
            <div className="space-y-2">
              <Label>{t('طريقة الدفع')}</Label>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1" role="radiogroup" aria-label={t('طريقة الدفع')}>
                {([
                  ['credit', t('آجل (ذمم)')],
                  ['cash', t('مدفوعة فوراً')],
                ] as [PaymentMethod, string][]).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={method === value}
                    className={cn(
                      'rounded-md px-2 py-1.5 text-sm font-medium transition-colors',
                      method === value ? 'bg-white text-navy-800 shadow-sm' : 'text-slate-500 hover:text-slate-700',
                    )}
                    onClick={() => setMethod(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            {method === 'cash' ? (
              <div className="space-y-2">
                <Label htmlFor="pi-cash">{t('دُفعت من (خزينة / بنك / محفظة / جاري شريك)')} <span className="text-red-500">*</span></Label>
                <CashAccountField side={side} yardId={yardId} id="pi-cash" value={cashAccountId} onChange={setCashAccountId} />
                {error('cash_account_id')}
              </div>
            ) : null}
            {method === 'credit' ? (
              <div className="space-y-2">
                <Label htmlFor="pi-due">{t('تاريخ الاستحقاق')}</Label>
                <FieldInput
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
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="pi-sup-number">{t('رقم فاتورة المورد')}</Label>
              <FieldInput id="pi-sup-number" value={supplierNumber} onChange={(event) => setSupplierNumber(event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pi-sup-date">{t('تاريخ فاتورة المورد')}</Label>
              <FieldInput id="pi-sup-date" type="date" value={supplierDate} onChange={(event) => setSupplierDate(event.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5 rounded-lg bg-slate-50 p-3 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={taxable} onChange={(event) => setTaxable(event.target.checked)} />
              {t('خاضعة للضريبة')} ({rate}%)
            </label>
            <p className="flex justify-between text-slate-600"><span>{t('الإجمالي قبل الضريبة')}</span><span dir="ltr" className="font-mono">{formatAmount(fromCents(subtotal))}</span></p>
            <p className="flex justify-between text-slate-600"><span>{t('الضريبة')}</span><span dir="ltr" className="font-mono">{formatAmount(fromCents(tax))}</span></p>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-navy-800 px-3 py-2.5 text-white">
            <span className="text-sm">{t('الإجمالي')}</span>
            <span dir="ltr" className="font-mono text-lg font-bold" data-testid="pi-total">{formatAmount(fromCents(subtotal + tax))}</span>
          </div>
          <div className="flex gap-2 [&>button]:flex-1">
            <Button type="button" variant="outline" onClick={() => navigate(list)}>{t('إلغاء')}</Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : null}
              {t('حفظ الفاتورة')}
            </Button>
          </div>
        </aside>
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
