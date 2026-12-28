import { formatDate } from '@/lib/formatDate'
import { useMemo, useState } from 'react'
import { formatAmount } from '../shared/formatAmount'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AlertTriangle, ArrowRight, Eye, FileText, Loader2, Send } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { FieldInput } from '@/components/ui/field-input'
import { SelectField } from '@/components/ui/select-field'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { ClientSelect } from '@/features/clients/components/ClientSelect'

import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { openBlobInNewTab } from '@/lib/authorizedDownload'
import { useAuthStore } from '@/store/authStore'
import { localizedName } from '@/i18n/locale'
import { t } from '@/i18n/t'
import { useBillableClientItems, useIssueClientInvoice, usePreviewClientInvoice, useShipmentsToInvoice } from '../../hooks/useClientInvoices'
import type { BillableClientItems, BillableClientTrip, ClientInvoiceInput, ClientInvoiceLineInput } from '../../types/clientInvoice.type'
import { fieldErrors, fromCents, toCents, today } from '../expenses/expenseFormUtils'
import { CLIENT_RECEIPTS_STORE } from '../../constants/permissions'

const LIST = '/accounting/client-invoices'

/** A picked line: whether it is on the invoice, its price and (trips) which base price. */
interface LineState {
  selected: boolean
  useCurrent: boolean
  price: string
}

type Lines = Record<string, LineState>

const tripKey = (id: number) => `trip-${id}`
const serviceKey = (id: number) => `service-${id}`

function tripBase(trip: BillableClientTrip, useCurrent: boolean): string {
  return useCurrent && trip.current_contract_price !== null ? trip.current_contract_price : trip.client_price
}

function initialLines(items: BillableClientItems): Lines {
  const lines: Lines = {}
  for (const trip of items.trips) lines[tripKey(trip.id)] = { selected: true, useCurrent: false, price: trip.client_price }
  for (const service of items.services) lines[serviceKey(service.id)] = { selected: true, useCurrent: false, price: service.price }
  return lines
}

/** New client invoice: client → shipment → its trips and services not yet invoiced → preview → issue. */
export function ClientInvoiceFormPage() {
  // From the ready-to-invoice list: ?shipment_id= opens straight on that shipment and its client.
  const [params] = useSearchParams()
  const presetShipment = Number(params.get('shipment_id')) || null
  const [pickedClient, setPickedClient] = useState<number | null>(null)
  const [shipmentId, setShipmentId] = useState<number | null>(presetShipment)
  const { data: items, isLoading: itemsLoading } = useBillableClientItems(shipmentId)
  const presetClient = presetShipment !== null && shipmentId === presetShipment ? (items?.shipment.client?.id ?? null) : null
  const clientId = pickedClient ?? presetClient
  const setClientId = setPickedClient
  const { data: shipments, isLoading: shipmentsLoading } = useShipmentsToInvoice(clientId)

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="space-y-1">
        <Link to={LIST} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-700">
          <ArrowRight className="h-4 w-4 ltr:rotate-180" />
          {t('فواتير العملاء')}
        </Link>
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <FileText className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-xl font-bold text-slate-800">{t('فاتورة عميل جديدة')}</h1>
            <p className="text-sm text-slate-500">{t('مدين: العملاء — دائن: إيرادات النقل / الخدمات وضريبة المخرجات')}</p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="space-y-2">
            <Label>{t('العميل')} <span className="text-red-500">*</span></Label>
            <ClientSelect
              activity="transport"
              value={clientId}
              onChange={(id) => {
                setClientId(id)
                setShipmentId(null)
              }}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ci-shipment">{t('الشحنة')} <span className="text-red-500">*</span></Label>
            <SelectField
              id="ci-shipment"
              options={(shipments ?? []).map((shipment) => ({
                value: shipment.id,
                label: shipment.transaction_number,
                hint: `${shipment.billable_trips} ${t('رحلة')} · ${shipment.billable_services} ${t('خدمة')}`,
              }))}
              value={shipmentId}
              disabled={!clientId}
              loading={shipmentsLoading}
              placeholder={t('اختر الشحنة')}
              searchPlaceholder={t('ابحث برقم المعاملة...')}
              onChange={setShipmentId}
            />
            {clientId && shipments && shipments.length === 0 ? (
              <p className="text-sm text-slate-500">{t('لا توجد شحنات لهذا العميل فيها بنود لم تُفوتر.')}</p>
            ) : null}
          </div>
        </div>
      </div>

      {itemsLoading ? <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" /> : null}
      {clientId && items && shipmentId === items.shipment.id ? (
        <InvoiceLinesForm key={items.shipment.id} clientId={clientId} items={items} />
      ) : !itemsLoading ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-slate-200 bg-white px-4 py-10 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-50 text-slate-400">
            <FileText className="h-5 w-5" aria-hidden />
          </span>
          <p className="text-sm text-slate-500">{clientId ? t('اختر الشحنة لعرض بنودها') : t('اختر العميل ثم الشحنة لعرض بنودها')}</p>
        </div>
      ) : null}
    </TransportListPageLayout>
  )
}

/** yyyy-mm-dd + days (local calendar). */
function addDays(day: string, days: number): string {
  const [y, m, d] = day.split('-').map(Number)
  const date = new Date(y, m - 1, d + days)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function InvoiceLinesForm({ clientId, items }: { clientId: number; items: BillableClientItems }) {
  const navigate = useNavigate()
  const preview = usePreviewClientInvoice()
  const issue = useIssueClientInvoice()
  const [lines, setLines] = useState<Lines>(() => initialLines(items))
  const [date, setDate] = useState(today())
  const termsDays = items.payment_terms?.days ?? 0
  // The due date follows the invoice date by the payment terms until the accountant changes it.
  const [dueDate, setDueDate] = useState(() => addDays(today(), termsDays))
  const [dueTouched, setDueTouched] = useState(false)
  const depositBalance = Number(items.deposit_balance ?? 0)
  const canCollect = useAuthStore((state) => state.hasPermission(CLIENT_RECEIPTS_STORE))
  // On by default when the client has deposits: the invoice is collected from them as it is issued.
  const [applyDeposits, setApplyDeposits] = useState(depositBalance > 0 && canCollect)
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const setLine = (key: string, patch: Partial<LineState>) => setLines((current) => ({ ...current, [key]: { ...current[key], ...patch } }))

  const subtotalCents = useMemo(() => {
    let cents = 0
    for (const trip of items.trips) {
      const line = lines[tripKey(trip.id)]
      if (line?.selected) cents += toCents(line.price)
    }
    for (const service of items.services) {
      const line = lines[serviceKey(service.id)]
      if (line?.selected) cents += Math.round(toCents(line.price) * Number(service.quantity))
    }
    return cents
  }, [items, lines])

  /** The payload, or null with errors when a line is below its base price or nothing is picked. */
  const build = (): ClientInvoiceInput | null => {
    const payload: ClientInvoiceLineInput[] = []
    const missing: Record<string, string> = {}
    items.trips.forEach((trip) => {
      const line = lines[tripKey(trip.id)]
      if (!line?.selected) return
      const base = tripBase(trip, line.useCurrent)
      if (toCents(line.price) < toCents(base)) missing[tripKey(trip.id)] = `${t('السعر لا يقل عن')} ${formatAmount(base)}`
      payload.push({ type: 'trip', transport_trip_id: trip.id, use_current_price: line.useCurrent, unit_price: Number(line.price) })
    })
    items.services.forEach((service) => {
      const line = lines[serviceKey(service.id)]
      if (!line?.selected) return
      if (toCents(line.price) < toCents(service.price)) missing[serviceKey(service.id)] = `${t('السعر لا يقل عن')} ${formatAmount(service.price)}`
      payload.push({ type: 'service', shipment_service_item_id: service.id, unit_price: Number(line.price) })
    })
    if (payload.length === 0) missing.lines = t('اختر بندًا واحدًا على الأقل')
    if (dueDate < date) missing.due_date = t('يجب أن يكون تاريخ الاستحقاق في يوم الفاتورة أو بعده')
    setErrors(missing)
    if (Object.keys(missing).length) return null
    return { client_id: clientId, shipment_id: items.shipment.id, invoice_date: date, due_date: dueDate, notes: notes.trim() || null, apply_deposits: applyDeposits, lines: payload }
  }

  const onPreview = () => {
    const data = build()
    if (!data) return
    preview.mutate(data, {
      onSuccess: (blob) => openBlobInNewTab(blob),
      onError: (error: unknown) => setErrors(fieldErrors(error)),
    })
  }

  const onIssue = () => {
    const data = build()
    if (!data) return
    if (!confirm(t('بعد الإصدار لا تُعدَّل الفاتورة؛ أي تغيير يكون بإشعار تخفيض أو إضافة. إصدار الفاتورة؟'))) return
    issue.mutate(data, {
      onSuccess: (invoice) => navigate(`${LIST}/${invoice.id}`),
      onError: (error: unknown) => setErrors(fieldErrors(error)),
    })
  }

  const serverLineError = (index: number) => errors[`lines.${index}.unit_price`] ?? errors[`lines.${index}.transport_trip_id`] ?? errors[`lines.${index}.shipment_service_item_id`]
  const selectedKeys = [
    ...items.trips.filter((trip) => lines[tripKey(trip.id)]?.selected).map((trip) => tripKey(trip.id)),
    ...items.services.filter((service) => lines[serviceKey(service.id)]?.selected).map((service) => serviceKey(service.id)),
  ]
  const lineError = (key: string) => {
    const index = selectedKeys.indexOf(key)
    const message = errors[key] ?? (index >= 0 ? serverLineError(index) : undefined)
    return message ? <p className="text-xs text-red-500">{message}</p> : null
  }

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start" data-testid="client-invoice-lines">
      {/* what is billed, on the wide side */}
      <section className="min-w-0 space-y-3 rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="flex flex-wrap items-center gap-2 font-semibold text-slate-800">
          <span className="rounded-full bg-navy-50 px-2 py-0.5 text-xs font-medium text-navy-700">{selectedKeys.length} / {items.trips.length + items.services.length}</span>
          {t('بنود الشحنة')} {items.shipment.transaction_number}
          {items.shipment.client ? <span className="ms-2 text-sm font-normal text-slate-500">{localizedName(items.shipment.client)}</span> : null}
        </h2>
        <p className="text-xs text-slate-500">{t('تظهر الرحلات المكتملة فقط (مع إثبات التسليم إذا كانت للعميل). يمكن زيادة السعر ولا يمكن تقليله.')}</p>
      </div>

      {items.trips.length + items.services.length === 0 ? (
        <p className="text-sm text-slate-500">{t('لا توجد بنود متاحة للفوترة في هذه الشحنة.')}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="w-10 p-2" />
                <th className="p-2 text-start">{t('البند')}</th>
                <th className="w-20 p-2 text-start">{t('الكمية')}</th>
                <th className="w-48 p-2 text-start">{t('سعر الوحدة')}</th>
                <th className="w-32 p-2 text-start">{t('الإجمالي')}</th>
              </tr>
            </thead>
            <tbody>
              {items.trips.map((trip) => {
                const key = tripKey(trip.id)
                const line = lines[key]
                const base = tripBase(trip, line.useCurrent)
                return (
                  <tr key={key} className={cn('border-t border-slate-100 align-middle', !line.selected && 'opacity-50')}>
                    <td className="p-2">
                      <input type="checkbox" aria-label={trip.trip_number} checked={line.selected} onChange={(event) => setLine(key, { selected: event.target.checked })} />
                    </td>
                    <td className="space-y-1 p-2">
                      <p className="font-medium text-slate-800">
                        {t('رحلة')} <span className="font-mono">{trip.trip_number}</span>
                      </p>
                      <p className="text-xs text-slate-500">
                        {trip.from ?? '—'} ← {trip.to ?? '—'}
                        {trip.containers.length ? ` · ${trip.containers.join('، ')}` : ''}
                        {trip.completed_at ? ` · ${formatDate(trip.completed_at)}` : ''}
                      </p>
                      {trip.price_changed ? (
                        <div className="space-y-1 rounded-lg bg-amber-50 p-2 text-xs text-amber-800" data-testid={`price-changed-${trip.id}`}>
                          <p className="flex items-center gap-1 font-medium">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            {t('تغيّر سعر العقد بعد إنشاء الرحلة. اختر السعر:')}
                          </p>
                          <label className="flex items-center gap-1.5">
                            <input
                              type="radio"
                              name={`price-${trip.id}`}
                              checked={!line.useCurrent}
                              onChange={() => setLine(key, { useCurrent: false, price: trip.client_price })}
                            />
                            {t('سعر الرحلة وقت إنشائها')} <span dir="ltr" className="font-mono">{formatAmount(trip.client_price)}</span>
                          </label>
                          <label className="flex items-center gap-1.5">
                            <input
                              type="radio"
                              name={`price-${trip.id}`}
                              checked={line.useCurrent}
                              onChange={() => setLine(key, { useCurrent: true, price: trip.current_contract_price ?? trip.client_price })}
                            />
                            {t('سعر العقد الحالي')} <span dir="ltr" className="font-mono">{formatAmount(trip.current_contract_price)}</span>
                            <span className="text-amber-700">({t('سيُحدَّث سعر الرحلة نفسها')})</span>
                          </label>
                        </div>
                      ) : null}
                    </td>
                    <td className="p-2 font-mono">1</td>
                    <td className="space-y-1 p-2">
                      <NumberInput aria-label={`${t('سعر')} ${trip.trip_number}`} value={line.price} onValueChange={(value) => setLine(key, { price: value })} disabled={!line.selected} />
                      {toCents(line.price) > toCents(base) ? <p className="text-xs text-sky-700">{t('زيادة على')} {formatAmount(base)}</p> : null}
                      {lineError(key)}
                    </td>
                    <td className="p-2 font-mono" dir="ltr">{formatAmount(line.price)}</td>
                  </tr>
                )
              })}
              {items.services.map((service) => {
                const key = serviceKey(service.id)
                const line = lines[key]
                const name = service.service ? localizedName(service.service) : t('خدمة')
                return (
                  <tr key={key} className={cn('border-t border-slate-100 align-middle', !line.selected && 'opacity-50')}>
                    <td className="p-2">
                      <input type="checkbox" aria-label={name} checked={line.selected} onChange={(event) => setLine(key, { selected: event.target.checked })} />
                    </td>
                    <td className="space-y-1 p-2">
                      <p className="font-medium text-slate-800">{name}</p>
                      {service.notes ? <p className="text-xs text-slate-500">{service.notes}</p> : null}
                    </td>
                    <td className="p-2 font-mono">{Number(service.quantity)}</td>
                    <td className="space-y-1 p-2">
                      <NumberInput aria-label={`${t('سعر')} ${name}`} value={line.price} onValueChange={(value) => setLine(key, { price: value })} disabled={!line.selected} />
                      {toCents(line.price) > toCents(service.price) ? <p className="text-xs text-sky-700">{t('زيادة على')} {formatAmount(service.price)}</p> : null}
                      {lineError(key)}
                    </td>
                    <td className="p-2 font-mono" dir="ltr">{fromCents(Math.round(toCents(line.price) * Number(service.quantity)))}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {errors.lines ? <p className="text-sm text-red-500">{errors.lines}</p> : null}
      </section>

      {/* the terms, the total and issuing, beside the lines on wide screens */}
      <aside className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 xl:sticky xl:top-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-1">
        <div className="space-y-2">
          <Label htmlFor="ci-date">{t('تاريخ الفاتورة')} <span className="text-red-500">*</span></Label>
          <FieldInput
            id="ci-date"
            type="date"
            max={today()}
            value={date}
            onChange={(event) => {
              setDate(event.target.value)
              if (!dueTouched && event.target.value) setDueDate(addDays(event.target.value, termsDays))
            }}
          />
          {errors.invoice_date ? <p className="text-sm text-red-500">{errors.invoice_date}</p> : null}
        </div>
        <div className="space-y-2">
          <Label htmlFor="ci-due">{t('تاريخ الاستحقاق')} <span className="text-red-500">*</span></Label>
          <FieldInput
            id="ci-due"
            type="date"
            min={date}
            value={dueDate}
            onChange={(event) => {
              setDueDate(event.target.value)
              setDueTouched(true)
            }}
          />
          <p className="text-xs text-slate-500" data-testid="ci-terms">
            {dueDate === date ? t('نقدي') : t('آجل')}
            {' · '}
            {items.payment_terms?.source === 'contract'
              ? `${t('مدة السداد من العقد')}: ${termsDays} ${t('يوم')}`
              : items.payment_terms?.source === 'client'
                ? `${t('أيام الائتمان من ملف العميل')}: ${termsDays} ${t('يوم')}`
                : t('لا توجد مدة سداد في العقد أو ملف العميل')}
          </p>
          {errors.due_date ? <p className="text-sm text-red-500">{errors.due_date}</p> : null}
        </div>
        <div className="space-y-2 md:col-span-2 xl:col-span-1">
          <Label htmlFor="ci-notes">{t('ملاحظات (تظهر على الفاتورة)')}</Label>
          <FieldInput id="ci-notes" value={notes} onChange={(event) => setNotes(event.target.value)} />
        </div>
      </div>

      {depositBalance > 0 && canCollect ? (
        <label className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm" data-testid="ci-apply-deposits">
          <input type="checkbox" className="mt-0.5" checked={applyDeposits} onChange={(event) => setApplyDeposits(event.target.checked)} />
          <span>
            <span className="font-medium text-emerald-900">{t('تحصيل الفاتورة من رصيد أمانات العميل عند الإصدار')}</span>
            <span className="block text-xs text-emerald-800">
              {t('رصيد الأمانات')}: <span dir="ltr" className="font-mono">{formatAmount(items.deposit_balance)}</span>
              {' · '}
              {t('يُخصم منه بقدر قيمة الفاتورة، ويبقى الباقي للعميل')}
            </span>
          </span>
        </label>
      ) : null}

      <div className="rounded-lg bg-navy-800 px-3 py-2.5 text-white">
        <p className="flex items-center justify-between gap-2">
          <span className="text-sm">{t('الإجمالي قبل الضريبة')}</span>
          <span dir="ltr" className="font-mono text-lg font-bold">{formatAmount(fromCents(subtotalCents))}</span>
        </p>
        <p className="text-xs text-navy-100">{t('(الضريبة تظهر في المعاينة)')}</p>
      </div>
      <div>
        <div className="flex gap-2 [&>button]:flex-1">
          <Button type="button" variant="outline" onClick={onPreview} disabled={preview.isPending || issue.isPending}>
            {preview.isPending ? <Loader2 className="ms-1 h-4 w-4 animate-spin" /> : <Eye className="ms-1 h-4 w-4" />}
            {t('معاينة')}
          </Button>
          <Button type="button" onClick={onIssue} disabled={issue.isPending || preview.isPending}>
            {issue.isPending ? <Loader2 className="ms-1 h-4 w-4 animate-spin" /> : <Send className="ms-1 h-4 w-4" />}
            {t('إصدار الفاتورة')}
          </Button>
        </div>
      </div>
      </aside>
    </div>
  )
}
