import { useMemo, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useDownloadPodPdf, useViewPodPdf } from '@/features/transport/hooks/useTransportPod'
import {
  podClientName,
  podContainerNumber,
  podTransactionNumber,
} from '@/features/transport/utils/transportPod.helpers'
import type { Shipment } from '../../types/shipment.type'
import { useFollowUpTransportTracking } from '../../hooks/useFollowUpTransportTracking'
import {
  followUpTransportEventContainer,
  followUpTransportEventLabel,
  formatFollowUpCompactDateTime,
  formatFollowUpRelativeTime,
  formatFollowUpShortDateTime,
} from '../../utils/followUpTransportLabels'
import type {
  FollowUpTransportRouteView,
  FollowUpTransportSummaryView,
  FollowUpTransportUnitRow,
} from '../../utils/followUpTransportTracking'
import type { ShipmentActivityLog } from '../../types/activity.type'

interface FollowUpTransportTabProps {
  shipment: Shipment
}

const INITIAL_TIMELINE = 6

function statusToneClass(status: string): string {
  switch (status) {
    case 'completed':
      return 'bg-emerald-50 text-emerald-800'
    case 'delivered':
      return 'bg-teal-50 text-teal-800'
    case 'in_transit':
    case 'in_operation':
      return 'bg-amber-50 text-amber-900'
    case 'heading':
      return 'bg-sky-50 text-sky-800'
    case 'planned':
      return 'bg-indigo-50 text-indigo-800'
    case 'cancelled':
      return 'bg-rose-50 text-rose-800'
    default:
      return 'bg-slate-100 text-slate-700'
  }
}

function TransportSummaryCard({ summary }: { summary: FollowUpTransportSummaryView }) {
  return (
    <section className="rounded-md border border-slate-200 bg-white p-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm font-semibold text-slate-800">حالة النقل:</p>
        <span
          className={`inline-flex rounded-md px-2 py-0.5 text-sm font-semibold ${statusToneClass(summary.headlineStatus)}`}
        >
          {summary.headlineLabel}
        </span>
        {summary.transportFinished && (
          <span className="text-xs text-emerald-700">اكتمل نقل الشحنة بالكامل</span>
        )}
      </div>

      <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2 xl:grid-cols-4">
        <Fact label="نوع النقل" value={summary.transportTypeLabel} />
        <Fact label="المسار" value={summary.routeLabel} ltr />
        <Fact
          label="موعد الخروج المتوقع"
          value={formatFollowUpCompactDateTime(summary.expectedDepartureAt)}
          ltr
        />
        <Fact
          label="أمر النقل"
          value={
            summary.orderNumber
              ? `${summary.orderNumber}${summary.orderStatusLabel ? ` · ${summary.orderStatusLabel}` : ''}`
              : 'لا يوجد بعد'
          }
          ltr={Boolean(summary.orderNumber)}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t border-slate-100 pt-3 text-sm">
        <span className="font-semibold text-slate-800">{summary.unitNoun}</span>
        {summary.countsLine ? (
          <span className="text-slate-600">{summary.countsLine}</span>
        ) : null}
        <span className="ms-auto text-xs text-slate-500">
          آخر تحديث: {formatFollowUpRelativeTime(summary.lastUpdateAt)}
        </span>
      </div>
    </section>
  )
}

function Fact({
  label,
  value,
  ltr = false,
}: {
  label: string
  value: string
  ltr?: boolean
}) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] text-slate-500">{label}</p>
      <p
        className={`truncate font-medium text-slate-800 ${ltr ? 'font-mono text-start' : ''}`}
        dir={ltr ? 'ltr' : undefined}
      >
        {value || '—'}
      </p>
    </div>
  )
}

function UnitsTable({
  sea,
  units,
  canDownloadPod,
}: {
  sea: boolean
  units: FollowUpTransportUnitRow[]
  canDownloadPod: boolean
}) {
  const { mutate: downloadPdf, isPending: downloading } = useDownloadPodPdf()
  const { mutate: viewPdf, isPending: viewing } = useViewPodPdf()

  if (units.length === 0) {
    return (
      <section className="rounded-md border border-slate-200 bg-white p-3">
        <h3 className="text-sm font-semibold text-slate-800">
          {sea ? 'تتبع الحاويات' : 'تتبع الرحلات'}
        </h3>
        <p className="mt-2 text-sm text-slate-500">
          {sea
            ? 'لا توجد حاويات مرتبطة بأمر النقل بعد.'
            : 'لا توجد رحلات مسجّلة بعد.'}
        </p>
      </section>
    )
  }

  return (
    <section className="overflow-hidden rounded-md border border-slate-200 bg-white">
      <div className="border-b border-slate-100 px-3 py-2">
        <h3 className="text-sm font-semibold text-slate-800">
          {sea ? 'تتبع الحاويات' : 'تتبع الرحلات'}
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-3 py-2 text-start font-medium">{sea ? 'الحاوية' : 'رقم الرحلة'}</th>
              <th className="px-3 py-2 text-start font-medium">السائق</th>
              <th className="px-3 py-2 text-start font-medium">المركبة</th>
              <th className="px-3 py-2 text-start font-medium">الحالة</th>
              <th className="px-3 py-2 text-start font-medium">POD</th>
              <th className="px-3 py-2 text-start font-medium">آخر تحديث</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {units.map((unit) => (
              <tr key={unit.key} className="align-top">
                <td className="px-3 py-2.5">
                  <span className="font-mono text-sm font-semibold text-slate-900" dir="ltr">
                    {unit.identity}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-slate-800">{unit.driverName}</td>
                <td className="px-3 py-2.5">
                  <span className="font-mono text-slate-800" dir="ltr">
                    {unit.vehicleLabel}
                  </span>
                </td>
                <td className="px-3 py-2.5">
                  <span
                    className={`inline-flex rounded px-1.5 py-0.5 text-xs font-medium ${statusToneClass(
                      unit.tone === 'transit'
                        ? 'in_transit'
                        : unit.tone === 'unplanned'
                          ? 'not_started'
                          : unit.tone
                    )}`}
                  >
                    {unit.statusLabel}
                  </span>
                </td>
                <td className="px-3 py-2.5">
                  <p className="font-medium text-slate-800">{unit.podLabel}</p>
                  {unit.hasSignedEvidence ? (
                    <p className="text-[11px] text-slate-500">نسخة موقعة مرفوعة</p>
                  ) : null}
                  {canDownloadPod && unit.pod ? (
                    <div className="mt-0.5 flex flex-wrap gap-x-2 text-[11px]">
                      <button
                        type="button"
                        className="font-medium text-navy-700 hover:underline disabled:opacity-50"
                        disabled={viewing}
                        onClick={() =>
                          viewPdf({
                            orderId: unit.orderId ?? undefined,
                            podId: unit.pod?.id,
                            tripId: unit.tripId ?? undefined,
                            shipmentContainerId: unit.shipmentContainerId,
                            fallback: {
                              clientName: podClientName(unit.pod),
                              containerNumber: podContainerNumber(unit.pod),
                              transactionNumber: podTransactionNumber(unit.pod),
                              downloadFilename: unit.pod?.download_filename,
                            },
                          })
                        }
                      >
                        عرض POD
                      </button>
                      <button
                        type="button"
                        className="font-medium text-slate-500 hover:underline disabled:opacity-50"
                        disabled={downloading}
                        onClick={() =>
                          downloadPdf({
                            orderId: unit.orderId ?? undefined,
                            podId: unit.pod?.id,
                            tripId: unit.tripId ?? undefined,
                            shipmentContainerId: unit.shipmentContainerId,
                            fallback: {
                              clientName: podClientName(unit.pod),
                              containerNumber: podContainerNumber(unit.pod),
                              transactionNumber: podTransactionNumber(unit.pod),
                              downloadFilename: unit.pod?.download_filename,
                            },
                          })
                        }
                      >
                        تنزيل POD
                      </button>
                    </div>
                  ) : null}
                </td>
                <td className="px-3 py-2.5">
                  <span className="font-mono text-xs text-slate-600" dir="ltr">
                    {formatFollowUpShortDateTime(unit.lastUpdateAt)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function RouteCard({
  route,
  units,
  expectedDepartureAt,
}: {
  route: FollowUpTransportRouteView
  units: FollowUpTransportUnitRow[]
  expectedDepartureAt: string | null
}) {
  const actualStart = units.map((u) => u.actualStartAt).find(Boolean) ?? null
  const inTransit = units.map((u) => u.inTransitAt).find(Boolean) ?? null
  const delivered = units
    .map((u) => u.deliveredAt)
    .filter(Boolean)
    .sort((a, b) => new Date(b!).getTime() - new Date(a!).getTime())[0] ?? null
  const completed = units
    .map((u) => u.completedAt)
    .filter(Boolean)
    .sort((a, b) => new Date(b!).getTime() - new Date(a!).getTime())[0] ?? null

  return (
    <section className="grid gap-3 lg:grid-cols-2">
      <div className="rounded-md border border-slate-200 bg-white p-3">
        <h3 className="text-sm font-semibold text-slate-800">الاستلام</h3>
        <dl className="mt-2 space-y-1.5 text-sm">
          <div>
            <dt className="text-[11px] text-slate-500">المدينة</dt>
            <dd className="font-medium text-slate-800">{route.pickupCity || '—'}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-slate-500">الموقع</dt>
            <dd className="font-medium text-slate-800">{route.pickupLocation || '—'}</dd>
          </div>
          {route.pickupUrl ? (
            <a
              href={route.pickupUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-block text-xs font-medium text-navy-700 hover:underline"
            >
              فتح موقع الاستلام
            </a>
          ) : null}
        </dl>
      </div>

      <div className="rounded-md border border-slate-200 bg-white p-3">
        <h3 className="text-sm font-semibold text-slate-800">التسليم</h3>
        <dl className="mt-2 space-y-1.5 text-sm">
          <div>
            <dt className="text-[11px] text-slate-500">المدينة</dt>
            <dd className="font-medium text-slate-800">{route.deliveryCity || '—'}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-slate-500">الموقع</dt>
            <dd className="font-medium text-slate-800">{route.deliveryLocation || '—'}</dd>
          </div>
          {route.receiverName ? (
            <div>
              <dt className="text-[11px] text-slate-500">المستلم</dt>
              <dd className="font-medium text-slate-800">{route.receiverName}</dd>
            </div>
          ) : null}
          {route.deliveryUrl ? (
            <a
              href={route.deliveryUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-block text-xs font-medium text-navy-700 hover:underline"
            >
              فتح موقع التسليم
            </a>
          ) : null}
        </dl>
      </div>

      <div className="rounded-md border border-slate-200 bg-white p-3 lg:col-span-2">
        <h3 className="text-sm font-semibold text-slate-800">الأوقات التشغيلية</h3>
        <div className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
          <Fact label="موعد الخروج المتوقع" value={formatFollowUpCompactDateTime(expectedDepartureAt)} ltr />
          <Fact label="وقت بدء النقل" value={formatFollowUpCompactDateTime(actualStart)} ltr />
          <Fact label="وقت انطلاق الشحنة" value={formatFollowUpCompactDateTime(inTransit)} ltr />
          <Fact label="وقت التسليم" value={formatFollowUpCompactDateTime(delivered)} ltr />
          <Fact label="وقت اكتمال النقل" value={formatFollowUpCompactDateTime(completed)} ltr />
        </div>
      </div>
    </section>
  )
}

function OrderSummaryCard({ summary }: { summary: FollowUpTransportSummaryView }) {
  return (
    <section className="rounded-md border border-slate-200 bg-white p-3">
      <h3 className="text-sm font-semibold text-slate-800">أمر النقل</h3>
      <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
        <Fact label="رقم الأمر" value={summary.orderNumber || '—'} ltr={Boolean(summary.orderNumber)} />
        <Fact label="الحالة" value={summary.orderStatusLabel || '—'} />
      </div>
      <p className="mt-2 text-[11px] text-slate-500">
        رقم أمر النقل ثانوي — المرجع التشغيلي هو رقم المعاملة{summary.unitNoun.includes('حاوية') ? ' / الحاوية' : ''}.
      </p>
    </section>
  )
}

function TransportTimeline({
  events,
  denied,
  containerByTripId,
}: {
  events: ShipmentActivityLog[]
  denied: boolean
  containerByTripId?: Map<number, string>
}) {
  const [expanded, setExpanded] = useState(false)
  const visible = useMemo(
    () => (expanded ? events : events.slice(0, INITIAL_TIMELINE)),
    [events, expanded]
  )

  return (
    <section className="rounded-md border border-slate-200 bg-white p-3">
      <div>
        <h3 className="text-sm font-semibold text-slate-800">سجل حركة النقل</h3>
        <p className="text-xs text-slate-500">الأحدث أولاً — أحداث النقل المهمة فقط</p>
      </div>

      {denied ? (
        <p className="mt-2 text-sm text-slate-500">ليست لديك صلاحية عرض سجل حركة النقل.</p>
      ) : events.length === 0 ? (
        <p className="mt-2 text-sm text-slate-500">لا توجد أحداث نقل بعد.</p>
      ) : (
        <ol className="mt-2 divide-y divide-slate-100">
          {visible.map((item) => {
            const container = followUpTransportEventContainer(item, containerByTripId)
            const actor =
              item.actor?.name?.trim() ||
              (item.metadata?.actor_type === 'system' || item.actor_id == null
                ? 'النظام'
                : 'مستخدم غير معروف')
            return (
              <li key={item.id} className="py-2.5">
                <p className="text-sm font-medium text-slate-800">
                  {followUpTransportEventLabel(item, container)}
                </p>
                {container ? (
                  <p className="mt-0.5 text-xs text-slate-600">
                    الحاوية:{' '}
                    <span className="font-mono font-medium text-slate-800" dir="ltr">
                      {container}
                    </span>
                  </p>
                ) : null}
                <p className="mt-1 text-xs text-slate-500">
                  بواسطة: <span className="font-medium text-slate-700">{actor}</span>
                  {' · '}
                  <span className="font-mono" dir="ltr">
                    {formatFollowUpCompactDateTime(item.created_at)}
                  </span>
                </p>
              </li>
            )
          })}
        </ol>
      )}

      {!denied && events.length > INITIAL_TIMELINE ? (
        <Button
          type="button"
          variant="outline"
          className="mt-2 w-full"
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? 'عرض أقل' : 'عرض المزيد'}
        </Button>
      ) : null}
    </section>
  )
}

export function FollowUpTransportTab({ shipment }: FollowUpTransportTabProps) {
  const tracking = useFollowUpTransportTracking(shipment)
  const containerByTripId = useMemo(() => {
    const map = new Map<number, string>()
    for (const unit of tracking.units) {
      if (unit.identityKind === 'container' && unit.tripId != null) {
        map.set(unit.tripId, unit.identity)
      }
    }
    return map
  }, [tracking.units])

  if (tracking.isLoading) {
    return (
      <div className="flex h-40 items-center justify-center rounded-md border border-slate-200 bg-white">
        <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
      </div>
    )
  }

  return (
    <div className="space-y-3" dir="rtl">
      <TransportSummaryCard summary={tracking.summary} />

      {tracking.backendGaps.map((gap) => (
        <p
          key={gap}
          className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950"
        >
          فجوة بيانات: {gap}
        </p>
      ))}

      <UnitsTable
        sea={tracking.sea}
        units={tracking.units}
        canDownloadPod={tracking.canDownloadPod}
      />

      <RouteCard
        route={tracking.route}
        units={tracking.units}
        expectedDepartureAt={tracking.summary.expectedDepartureAt}
      />

      {tracking.summary.orderNumber ? <OrderSummaryCard summary={tracking.summary} /> : null}

      <TransportTimeline
        events={tracking.transportEvents}
        denied={tracking.activityDenied}
        containerByTripId={containerByTripId}
      />
    </div>
  )
}
