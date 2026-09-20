import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/store/authStore'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { todayIsoDate } from '../constants/finance.constants'
import { CLIENT_INVOICE_PERMISSIONS } from '../constants/clientInvoice.constants'
import { useShipmentInvoiceBoard } from '../hooks/useClientInvoices'
import { useIssueCombinedInvoice } from '../hooks/useIssueClientInvoice'
import { useShipmentExtraServices } from '../hooks/useShipmentExtraServices'
import { clientInvoiceService } from '../api/clientInvoiceService'
import { authorizedDownloadError, openBlobInNewTab } from '../utils/authorizedDownload'
import { formatFinancePartyName, formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import { extraServiceDisplayName } from '../utils/extraServiceDisplay'
import {
  contractFloor,
  feeInputIsValid,
  feeIsBelowFloor,
  formatFeeDefault,
  parseFeeAmount,
  splitAmountAcross,
  tripFeesMeetFloor,
  isCompanyPaidShipmentCharge,
  buildReviewInvoicePreview,
  financeTransportContractDefault,
  invoiceAppliesVat,
  brokerCommissionAmount,
} from '../utils/invoiceFeeReview'
import { summarizeBoardCard } from '../utils/shipmentInvoiceBoard'
import { FinanceQueryError } from './FinanceQueryError'
import { InvoiceDraftPreview } from './InvoiceDraftPreview'
import { useFinanceSettings } from '../hooks/useFinanceSettings'
import { useShipment } from '@/features/shipments/hooks/useShipments'
import { useShipmentCharges } from '@/features/shipments/hooks/useClearanceWorkflow'
import {
  CARGO_FORM_LABELS,
  OPERATION_TYPE_LABELS,
  SHIPMENT_MODE_LABELS,
  STAGE_LABELS,
  formatShipmentNumber,
} from '@/features/shipments/utils/shipmentLabels'
import { entityName } from '@/features/shipments/utils/shipmentDetailPresentation'
import { useTransportOrders } from '@/features/transport/hooks/useTransportOrders'
import { useTransportTrips } from '@/features/transport/hooks/useTransportTrips'
import type { TransportOrder } from '@/features/transport/types/transportOrder.type'
import type { ShipmentTransportSummaryTrip } from '@/features/shipments/types/shipment.type'
import { t } from '@/i18n/t'

interface ReviewTrip {
  id: number
  trip_number: string
  transport_order_id: number
  status?: string | null
  status_label?: string | null
  driver?: string | null
  vehicle?: string | null
}

function orderContractFloor(order: TransportOrder | undefined): number {
  if (!order) return 0
  return financeTransportContractDefault(order.containers ?? [], order.contract_minimum_price)
}

export function ReviewIssueShipmentInvoicePage() {
  const { shipmentId: shipmentIdParam } = useParams()
  const shipmentId = Number(shipmentIdParam)
  const navigate = useNavigate()
  const canStore = useAuthStore((s) => s.hasPermission(CLIENT_INVOICE_PERMISSIONS.store))
  const canPrint = useAuthStore((s) => s.hasPermission(CLIENT_INVOICE_PERMISSIONS.print))

  const shipmentQuery = useShipment(Number.isFinite(shipmentId) ? shipmentId : undefined)
  const boardQuery = useShipmentInvoiceBoard(
    { shipment_id: shipmentId, status: 'ready_to_issue', per_page: 1 },
    Number.isFinite(shipmentId)
  )
  const extraQuery = useShipmentExtraServices(
    { shipment_id: shipmentId, invoiced: false, per_page: 50 },
    Number.isFinite(shipmentId)
  )
  const settingsQuery = useFinanceSettings()
  const chargesQuery = useShipmentCharges(Number.isFinite(shipmentId) ? shipmentId : undefined)
  const ordersQuery = useTransportOrders(
    { shipment_id: shipmentId, per_page: 50 },
    Number.isFinite(shipmentId)
  )
  const tripsQuery = useTransportTrips(
    { shipment_id: shipmentId, per_page: 50 },
    Number.isFinite(shipmentId)
  )

  const shipment = shipmentQuery.data
  const boardCard = getPaginatedItems(boardQuery.data)[0]
  const summary = boardCard ? summarizeBoardCard(boardCard) : null
  const extraServices = getPaginatedItems(extraQuery.data).filter((row) => !row.is_invoiced)
  const charges = getPaginatedItems(chargesQuery.data).filter(isCompanyPaidShipmentCharge)
  const orders = getPaginatedItems(ordersQuery.data)
  const ordersById = useMemo(() => new Map(orders.map((order) => [order.id, order])), [orders])

  const trips = useMemo<ReviewTrip[]>(() => {
    const fromApi = getPaginatedItems(tripsQuery.data).filter((trip) => trip.status !== 'cancelled')
    if (fromApi.length > 0) {
      return fromApi.map((trip) => ({
        id: trip.id,
        trip_number: trip.trip_number,
        transport_order_id: trip.transport_order_id,
        status: trip.status,
        status_label: trip.status_label,
        driver: trip.driver?.name_ar || trip.driver?.name || null,
        vehicle: trip.vehicle?.plate_number || trip.vehicle?.vehicle_code || null,
      }))
    }
    return (shipment?.transport_summary?.trips ?? [])
      .filter((trip: ShipmentTransportSummaryTrip) => trip.status !== 'cancelled')
      .map((trip) => ({
        id: trip.id,
        trip_number: trip.trip_number,
        transport_order_id: trip.transport_order_id ?? 0,
        status: trip.status,
        status_label: trip.status_label,
        driver: trip.driver?.name || null,
        vehicle: trip.vehicle?.plate_number || trip.vehicle?.vehicle_code || null,
      }))
  }, [tripsQuery.data, shipment?.transport_summary?.trips])

  const [issueDate, setIssueDate] = useState(todayIsoDate)
  const [dueDate, setDueDate] = useState('')
  const [applyAdvances, setApplyAdvances] = useState(true)
  const [printAfter, setPrintAfter] = useState(true)
  const [notes, setNotes] = useState('')
  const [clearanceAmount, setClearanceAmount] = useState('')
  const [tripFees, setTripFees] = useState<Record<number, string>>({})
  const [seeded, setSeeded] = useState(false)
  const [printing, setPrinting] = useState(false)
  const { mutate, isPending } = useIssueCombinedInvoice()
  const busy = isPending || printing

  const clearanceFloor = contractFloor(
    summary?.clearanceContractMinimum ?? shipment?.applied_contract_price?.calculated_clearance_price
  )
  const includeClearance = summary?.includeClearance !== false
  const includeTransport = trips.length > 0
  const includeYard = summary?.includeYard ?? false

  useEffect(() => {
    setSeeded(false)
    setClearanceAmount('')
    setTripFees({})
    setIssueDate(todayIsoDate())
    setDueDate('')
    setNotes('')
  }, [shipmentId])

  useEffect(() => {
    if (seeded) return
    const clearanceDefault = formatFeeDefault(
      summary?.clearanceDefaultAmount ?? clearanceFloor
    )
    if (clearanceDefault) setClearanceAmount(clearanceDefault)

    if (trips.length === 0) {
      if (summary || shipment) setSeeded(true)
      return
    }

    const next: Record<number, string> = {}
    const grouped = new Map<number, ReviewTrip[]>()
    for (const trip of trips) {
      const key = trip.transport_order_id || 0
      const list = grouped.get(key) ?? []
      list.push(trip)
      grouped.set(key, list)
    }

    const shipmentTransportDefault = contractFloor(
      summary?.transportDefaultAmount ?? summary?.transportContractMinimum
    )
    let assigned = 0
    grouped.forEach((group, orderId) => {
      const order = ordersById.get(orderId)
      const total = orderContractFloor(order) || (grouped.size === 1 ? shipmentTransportDefault : 0)
      const parts = splitAmountAcross(total, group.length)
      group.forEach((trip, index) => {
        next[trip.id] = formatFeeDefault(parts[index])
      })
      assigned += total
    })
    if (assigned <= 0 && shipmentTransportDefault > 0) {
      const parts = splitAmountAcross(shipmentTransportDefault, trips.length)
      trips.forEach((trip, index) => {
        next[trip.id] = formatFeeDefault(parts[index])
      })
    }
    setTripFees(next)
    setSeeded(true)
  }, [seeded, summary, clearanceFloor, trips, ordersById, shipment])

  const tripAmountsByOrder = useMemo(() => {
    const grouped = new Map<number, string[]>()
    for (const trip of trips) {
      const list = grouped.get(trip.transport_order_id) ?? []
      list.push(tripFees[trip.id] ?? '')
      grouped.set(trip.transport_order_id, list)
    }
    return grouped
  }, [trips, tripFees])

  const tripGroups = useMemo(() => {
    const grouped = new Map<number, ReviewTrip[]>()
    for (const trip of trips) {
      const list = grouped.get(trip.transport_order_id) ?? []
      list.push(trip)
      grouped.set(trip.transport_order_id, list)
    }
    return [...grouped.entries()]
  }, [trips])

  const tripsValid =
    !includeTransport ||
    trips.every((trip) => {
      const order = ordersById.get(trip.transport_order_id)
      const floor = orderContractFloor(order)
      const amounts = tripAmountsByOrder.get(trip.transport_order_id) ?? []
      if (floor > 0) return tripFeesMeetFloor(amounts, floor)
      return feeInputIsValid(tripFees[trip.id] ?? '', 0, true)
    })

  const clearanceValid = feeInputIsValid(clearanceAmount, clearanceFloor, includeClearance)
  const clearanceNum = parseFeeAmount(clearanceAmount) ?? 0

  const settingValue = (key: string) =>
    settingsQuery.data?.find((row) => row.key === key)?.value ?? null
  const taxRate = Number(settingValue('shipment_tax')) || 15
  const appliesVat = invoiceAppliesVat(
    (shipment?.client as { invoice_type?: number } | undefined)?.invoice_type
  )
  const invoicePreview = useMemo(
    () =>
      buildReviewInvoicePreview({
        includeClearance,
        clearanceAmount: clearanceNum,
        trips: trips.map((trip) => ({
          id: trip.id,
          tripNumber: trip.trip_number,
          amount: parseFeeAmount(tripFees[trip.id] ?? '') ?? 0,
        })),
        extraServices: extraServices.map((row) => ({
          id: row.id,
          name: extraServiceDisplayName(row),
          amount: Number(row.price) || 0,
        })),
        reimbursements: charges.map((charge) => ({
          id: charge.id,
          name: charge.charge_type?.name_ar || charge.charge_type?.name_en || t('رسم'),
          amount: Number(charge.amount) || 0,
        })),
        taxRate,
        appliesVat,
      }),
    [
      includeClearance,
      clearanceNum,
      trips,
      tripFees,
      extraServices,
      charges,
      taxRate,
      appliesVat,
    ]
  )

  const confirm = () => {
    if (!canStore || !shipmentId || busy) return
    if (includeClearance) {
      if (!clearanceValid) {
        toast.error(
          feeIsBelowFloor(clearanceAmount, clearanceFloor)
            ? t('لا يمكن أن يكون المبلغ أقل من حد العقد')
            : t('أدخل مبلغ رسوم التخليص')
        )
        return
      }
    }
    if (includeTransport && !tripsValid) {
      toast.error(t('لا يمكن أن يكون المبلغ أقل من حد العقد'))
      return
    }

    mutate(
      {
        shipmentId,
        payload: {
          issue_date: issueDate || undefined,
          due_date: dueDate || undefined,
          apply_advances: applyAdvances,
          include_clearance: includeClearance,
          include_transport: includeTransport,
          include_yard: includeYard,
          yard_exit_id: includeYard && summary?.yardExitId ? summary.yardExitId : undefined,
          clearance_service_amount:
            includeClearance && clearanceNum > 0 ? clearanceNum : undefined,
          trip_fees: includeTransport
            ? trips.map((trip) => ({
                trip_id: trip.id,
                amount: parseFeeAmount(tripFees[trip.id] ?? '') ?? 0,
              }))
            : undefined,
          notes: notes.trim() || undefined,
        },
      },
      {
        onSuccess: async (invoice) => {
          if (printAfter && canPrint) {
            setPrinting(true)
            try {
              const blob = await clientInvoiceService.print(invoice.id)
              openBlobInNewTab(blob)
            } catch (err) {
              toast.error(authorizedDownloadError(err, t('تم الإصدار لكن تعذر فتح ملف الفاتورة')))
            } finally {
              setPrinting(false)
            }
          }
          navigate('/finance/invoicing')
        },
      }
    )
  }

  if (!Number.isFinite(shipmentId) || shipmentId <= 0) {
    return (
      <FinanceQueryError
        error={null}
        forbiddenMessage={t('ليس لديك صلاحية لإصدار الفاتورة')}
        errorMessage={t('تعذر تحميل بيانات الشحنة')}
        onRetry={() => navigate('/finance/invoicing')}
      />
    )
  }

  if (shipmentQuery.isError) {
    return (
      <FinanceQueryError
        error={shipmentQuery.error}
        forbiddenMessage={t('ليس لديك صلاحية لإصدار الفاتورة')}
        errorMessage={t('تعذر تحميل بيانات الشحنة')}
        onRetry={() => shipmentQuery.refetch()}
      />
    )
  }

  const loading = shipmentQuery.isLoading && !shipment

  const canIssue = Boolean(canStore && !busy && !loading && clearanceValid && tripsValid)

  return (
    <div className="animate-slide-up space-y-4 pb-24 lg:pb-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            to="/finance/invoicing"
            className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-800"
          >
            <ArrowRight className="h-4 w-4 ltr:rotate-180" />
            {t('فوترة الشحنات')}
          </Link>
          <h1 className="mt-1 text-xl font-bold text-slate-800">{t('مراجعة الرسوم والإصدار')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {t('أدخل المبالغ ثم أكّد الإصدار. سعر العقد حد أدنى فقط.')}
          </p>
        </div>
        <IssueAction busy={busy} disabled={!canIssue} onClick={confirm} className="hidden lg:inline-flex" />
      </div>

      {loading ? <div className="card p-6 text-sm text-slate-500">{t('جارٍ التحميل')}</div> : null}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-4">
          {shipment ? (
            <section className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-lg font-semibold text-slate-900" dir="ltr">
                    {formatShipmentNumber(shipment)}
                  </p>
                  <p className="mt-0.5 text-sm text-slate-700">{formatFinancePartyName(shipment.client)}</p>
                  {shipment.sub_client_id ? (
                    <p className="text-xs text-slate-500">
                      {t('العميل الفرعي')}: {formatFinancePartyName(shipment.sub_client)}
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="badge-neutral">{t(STAGE_LABELS[shipment.current_stage]) ?? shipment.current_stage}</span>
                  {shipment.bl_number ? (
                    <span className="badge-neutral font-mono" dir="ltr">
                      {t('بوليصة')}: {shipment.bl_number}
                    </span>
                  ) : null}
                </div>
              </div>
              <dl className="mt-3 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <InfoRow label={t('العقد')} value={shipment.contract?.contract_number} mono />
                <InfoRow
                  label={t('الحاويات')}
                  value={String(shipment.containers_count ?? shipment.containers?.length ?? '—')}
                />
                <InfoRow
                  label={t('وسيلة الشحن')}
                  value={t(SHIPMENT_MODE_LABELS[shipment.shipment_mode]) ?? shipment.shipment_mode}
                />
                <InfoRow
                  label={t('شكل البضاعة')}
                  value={t(CARGO_FORM_LABELS[shipment.cargo_form]) ?? shipment.cargo_form}
                />
              </dl>
              <details className="mt-2">
                <summary className="cursor-pointer text-xs text-slate-500 hover:text-slate-700">
                  {t('المزيد من بيانات الشحنة')}
                </summary>
                <dl className="mt-2 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
                  <InfoRow
                    label={t('نوع العملية')}
                    value={t(OPERATION_TYPE_LABELS[shipment.operation_type]) ?? shipment.operation_type}
                  />
                  <InfoRow
                    label={t('ميناء الوصول')}
                    value={entityName(shipment.port_of_entry, shipment.port_of_entry_id)}
                  />
                  <InfoRow
                    label={t('المخلص')}
                    value={entityName(shipment.broker ?? shipment.agent, shipment.broker_id ?? shipment.agent_id)}
                  />
                  {shipment.broker?.percentage != null && Number(shipment.broker.percentage) > 0 ? (
                    <InfoRow
                      label={t('نسبة الوسيط')}
                      value={`${Number(shipment.broker.percentage)}%`}
                    />
                  ) : null}
                </dl>
              </details>
            </section>
          ) : null}

          <section className="card space-y-5 p-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-800">{t('الرسوم')}</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {t('سعر العقد هو الافتراضي. الحسابات يمكنها الزيادة عند الإصدار وليس النقصان.')}
              </p>
            </div>

            {includeClearance ? (
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 sm:p-4">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="min-w-[220px] flex-1">
                    <Label htmlFor="review-clearance-amount">{t('رسوم التخليص')}</Label>
                    <input
                      id="review-clearance-amount"
                      className={`input mt-1 ${feeIsBelowFloor(clearanceAmount, clearanceFloor) ? 'input-error' : ''}`}
                      dir="ltr"
                      inputMode="decimal"
                      value={clearanceAmount}
                      onChange={(e) => setClearanceAmount(e.target.value)}
                      data-testid="review-clearance-amount"
                    />
                  </div>
                  <p
                    className={`pb-2 text-xs ${feeIsBelowFloor(clearanceAmount, clearanceFloor) ? 'text-red-600' : 'text-slate-500'}`}
                  >
                    {clearanceFloor > 0
                      ? `${t('الحد الأدنى للعقد')}: ${clearanceFloor.toFixed(2)}`
                      : t('لا يوجد سعر في العقد — أدخل المبلغ')}
                  </p>
                </div>
              </div>
            ) : null}

            {includeTransport ? (
              <div className="space-y-3">
                <h3 className="text-sm font-medium text-slate-800">{t('رسوم الرحلات')}</h3>
                {tripGroups.map(([orderId, group]) => {
                  const floor = orderContractFloor(ordersById.get(orderId))
                  const amounts = tripAmountsByOrder.get(orderId) ?? []
                  const below = floor > 0 && !tripFeesMeetFloor(amounts, floor)
                  const order = ordersById.get(orderId)
                  return (
                    <div key={orderId || 'none'} className="overflow-hidden rounded-xl border border-slate-100">
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                        <span>
                          {t('أمر النقل')}
                          {order?.order_number ? (
                            <span className="ms-1 font-mono" dir="ltr">
                              {order.order_number}
                            </span>
                          ) : null}
                        </span>
                        <span className={below ? 'font-medium text-red-600' : ''}>
                          {floor > 0
                            ? `${t('الحد الأدنى للعقد')}: ${floor.toFixed(2)}`
                            : t('لا يوجد سعر في العقد — أدخل المبلغ')}
                        </span>
                      </div>
                      <div className="divide-y divide-slate-100">
                        {group.map((trip) => (
                          <div
                            key={trip.id}
                            className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5"
                          >
                            <div className="min-w-0">
                              <p className="font-mono text-sm font-medium text-slate-800" dir="ltr">
                                {trip.trip_number}
                              </p>
                              <p className="text-xs text-slate-500">
                                {[trip.status_label || trip.status, trip.driver, trip.vehicle]
                                  .filter(Boolean)
                                  .join(' · ') || '—'}
                              </p>
                            </div>
                            <input
                              className={`input w-36 ${below ? 'input-error' : ''}`}
                              dir="ltr"
                              inputMode="decimal"
                              value={tripFees[trip.id] ?? ''}
                              onChange={(e) =>
                                setTripFees((current) => ({ ...current, [trip.id]: e.target.value }))
                              }
                              data-testid={`review-trip-fee-${trip.id}`}
                              aria-label={trip.trip_number}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : null}

            {charges.length > 0 ? (
              <div>
                <h3 className="mb-1 text-sm font-medium text-slate-800">{t('رسوم أخرى على الشحنة')}</h3>
                <p className="mb-2 text-xs text-slate-500">
                  {t('تُدرج الرسوم التي سدّدتها الشركة فقط، وليس ما سدّده العميل.')}
                </p>
                <FeeTable
                  rows={charges.map((charge) => ({
                    id: charge.id,
                    name: charge.charge_type?.name_ar || charge.charge_type?.name_en || t('رسم'),
                    amount: charge.amount,
                    extra: charge.payment_status,
                  }))}
                />
              </div>
            ) : null}

            {extraServices.length > 0 ? (
              <div>
                <h3 className="mb-2 text-sm font-medium text-slate-800">{t('خدمات إضافية')}</h3>
                <FeeTable
                  rows={extraServices.map((row) => ({
                    id: row.id,
                    name: extraServiceDisplayName(row),
                    amount: row.price,
                  }))}
                />
              </div>
            ) : null}

            {includeYard ? (
              <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
                {t('تُدرج رسوم الساحة تلقائياً في الفاتورة عند الإصدار.')}
              </p>
            ) : null}
          </section>

          <section className="card space-y-3 p-4">
            <h2 className="text-sm font-semibold text-slate-800">{t('الإصدار')}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="review-issue-date">{t('تاريخ الإصدار')}</Label>
                <input
                  id="review-issue-date"
                  type="date"
                  className="input mt-1 w-full"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="review-due-date">{t('تاريخ الاستحقاق')}</Label>
                <input
                  id="review-due-date"
                  type="date"
                  className="input mt-1 w-full"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-5">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={applyAdvances}
                  onChange={(e) => setApplyAdvances(e.target.checked)}
                />
                {t('تطبيق الدفعات المقدمة المتاحة')}
              </label>
              {canPrint ? (
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={printAfter}
                    onChange={(e) => setPrintAfter(e.target.checked)}
                  />
                  {t('فتح PDF الفاتورة بعد الإصدار')}
                </label>
              ) : null}
            </div>
            <div>
              <Label htmlFor="review-notes">{t('ملاحظات')}</Label>
              <textarea
                id="review-notes"
                className="input mt-1 min-h-[72px] w-full"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t('اختياري')}
              />
            </div>
          </section>

          <details className="card overflow-hidden">
            <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50">
              {t('معاينة النموذج الكامل')}
            </summary>
            <div className="border-t border-slate-100 p-3 sm:p-4">
              <InvoiceDraftPreview
                preview={invoicePreview}
                companyName={String(settingValue('company_name_ar') ?? settingValue('company_name_en') ?? '')}
                companyNameEn={String(settingValue('company_name_en') ?? '')}
                companyTaxNumber={String(settingValue('company_tax_number') ?? '')}
                companyCr={String(settingValue('company_commercial_registration') ?? '')}
                companyAddress={String(
                  settingValue('company_address_ar') ?? settingValue('company_address_en') ?? ''
                )}
                companyPhone={String(settingValue('company_phone') ?? '')}
                clientName={formatFinancePartyName(shipment?.client)}
                clientTaxNumber={(shipment?.client as { tax_number?: string | null } | undefined)?.tax_number}
                subClientName={
                  shipment?.sub_client_id ? formatFinancePartyName(shipment.sub_client) : null
                }
                transactionNumber={shipment ? formatShipmentNumber(shipment) : null}
                blNumber={shipment?.bl_number}
                issueDate={issueDate}
                dueDate={dueDate}
                notes={notes}
                invoiceType={(shipment?.client as { invoice_type?: number } | undefined)?.invoice_type}
              />
            </div>
          </details>
        </div>

        <aside className="card sticky top-4 space-y-4 p-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-800">{t('ملخص الفاتورة')}</h2>
            <p className="mt-3 text-2xl font-bold text-navy-800" dir="ltr">
              {formatInvoiceMoney(invoicePreview.total, 'SAR')}
            </p>
            <p className="text-xs text-slate-500">{t('إجمالي الفاتورة')}</p>
          </div>
          <ul className="space-y-2 text-sm">
            {invoicePreview.lines.length === 0 ? (
              <li className="text-slate-500">{t('لا توجد بنود بعد. أدخل الرسوم أعلاه لمعاينة الفاتورة.')}</li>
            ) : (
              invoicePreview.lines.map((line) => (
                <li key={line.key} className="flex items-start justify-between gap-3">
                  <span className="text-slate-600">{t(line.name)}</span>
                  <span className="shrink-0 font-medium tabular-nums" dir="ltr">
                    {formatInvoiceMoney(line.amount + line.tax)}
                  </span>
                </li>
              ))
            )}
          </ul>
          <dl className="space-y-1 border-t border-slate-100 pt-3 text-sm">
            <div className="flex justify-between gap-3 text-slate-600">
              <dt>{t('إجمالي الخدمات')}</dt>
              <dd dir="ltr">{formatInvoiceMoney(invoicePreview.subtotalService)}</dd>
            </div>
            {brokerCommissionAmount(
              invoicePreview.subtotalService,
              shipment?.broker?.percentage
            ) > 0 ? (
              <div className="flex justify-between gap-3 text-slate-600">
                <dt>
                  {t('عمولة الوسيط')} ({Number(shipment?.broker?.percentage)}%)
                </dt>
                <dd dir="ltr">
                  {formatInvoiceMoney(
                    brokerCommissionAmount(
                      invoicePreview.subtotalService,
                      shipment?.broker?.percentage
                    )
                  )}
                </dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-3 text-slate-600">
              <dt>{t('إجمالي الرسوم المستردة')}</dt>
              <dd dir="ltr">{formatInvoiceMoney(invoicePreview.subtotalReimbursement)}</dd>
            </div>
            <div className="flex justify-between gap-3 text-slate-600">
              <dt>
                {t('ضريبة القيمة المضافة')} ({invoicePreview.taxRate.toFixed(0)}%)
              </dt>
              <dd dir="ltr">{formatInvoiceMoney(invoicePreview.taxAmount)}</dd>
            </div>
          </dl>
          <IssueAction busy={busy} disabled={!canIssue} onClick={confirm} className="w-full" />
          {!canStore ? (
            <p className="text-xs text-red-600">{t('ليس لديك صلاحية لإصدار الفاتورة')}</p>
          ) : !canIssue && !loading && !busy ? (
            <p className="text-xs text-amber-700">{t('أدخل مبالغ صحيحة لا تقل عن سعر العقد.')}</p>
          ) : null}
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] text-slate-500">{t('إجمالي الفاتورة')}</p>
            <p className="font-semibold" dir="ltr">
              {formatInvoiceMoney(invoicePreview.total, 'SAR')}
            </p>
          </div>
          <IssueAction busy={busy} disabled={!canIssue} onClick={confirm} />
        </div>
      </div>
    </div>
  )
}

function IssueAction({
  busy,
  disabled,
  onClick,
  className,
}: {
  busy: boolean
  disabled: boolean
  onClick: () => void
  className?: string
}) {
  return (
    <Button type="button" className={`btn-primary ${className ?? ''}`} disabled={disabled} onClick={onClick}>
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {t('تأكيد الإصدار')}
    </Button>
  )
}

function InfoRow({
  label,
  value,
  mono,
}: {
  label: string
  value?: string | null
  mono?: boolean
}) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className={`mt-0.5 font-medium text-slate-800 ${mono ? 'font-mono' : ''}`} dir={mono ? 'ltr' : undefined}>
        {value?.trim() || '—'}
      </dd>
    </div>
  )
}

function FeeTable({
  rows,
}: {
  rows: Array<{ id: number; name: string; amount?: string | number | null; extra?: string | null }>
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-slate-500">
          <tr>
            <th className="px-3 py-2 text-start font-medium">{t('البند')}</th>
            <th className="px-3 py-2 text-end font-medium">{t('المبلغ')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-slate-100">
              <td className="px-3 py-2 text-slate-800">
                {row.name}
                {row.extra ? <span className="ms-2 text-xs text-slate-400">{row.extra}</span> : null}
              </td>
              <td className="px-3 py-2 text-end font-medium" dir="ltr">
                {formatInvoiceMoney(row.amount)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
