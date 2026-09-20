import { useMemo, useState, type ReactNode } from 'react'
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  FileCheck2,
  Loader2,
  Route,
  Truck,
} from 'lucide-react'
import { useDownloadPodPdf, useViewPodPdf } from '@/features/transport/hooks/useTransportPod'
import {
  podClientName,
  podContainerNumber,
  podTransactionNumber,
} from '@/features/transport/utils/transportPod.helpers'
import type { Shipment } from '../../types/shipment.type'
import { isTransportNotRequired, TRANSPORT_NOT_REQUIRED_LABEL_AR } from '../../utils/shipmentTransportRequirement'
import { HandShipmentToAccountsButton } from '../workflow/HandShipmentToAccountsButton'
import { useFollowUpTransportTracking } from '../../hooks/useFollowUpTransportTracking'
import {
  followUpTransportEventContainer,
  followUpTransportEventLabel,
  formatFollowUpCompactDateTime,
  formatFollowUpRelativeTime,
  formatFollowUpShortDateTime,
} from '../../utils/followUpTransportLabels'
import type {
  FollowUpTransportSummaryView,
  FollowUpTransportUnitRow,
} from '../../utils/followUpTransportTracking'
import type { ShipmentActivityLog } from '../../types/activity.type'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

interface FollowUpTransportTabProps {
  shipment: Shipment
}

const INITIAL_TIMELINE = 4

function statusToneClass(status: string): string {
  switch (status) {
    case 'completed':
      return 'bg-emerald-500/15 text-emerald-800 ring-emerald-500/20'
    case 'delivered':
      return 'bg-teal-500/15 text-teal-800 ring-teal-500/20'
    case 'in_transit':
    case 'in_operation':
      return 'bg-amber-500/15 text-amber-900 ring-amber-500/20'
    case 'heading':
      return 'bg-sky-500/15 text-sky-800 ring-sky-500/20'
    case 'planned':
      return 'bg-indigo-500/15 text-indigo-800 ring-indigo-500/20'
    case 'cancelled':
      return 'bg-rose-500/15 text-rose-800 ring-rose-500/20'
    default:
      return 'bg-slate-500/10 text-slate-700 ring-slate-500/15'
  }
}

function unitAccentClass(tone: string): string {
  switch (tone) {
    case 'completed':
      return 'bg-emerald-500'
    case 'delivered':
      return 'bg-teal-500'
    case 'transit':
      return 'bg-amber-500'
    case 'heading':
      return 'bg-sky-500'
    case 'planned':
      return 'bg-indigo-400'
    case 'cancelled':
      return 'bg-rose-500'
    default:
      return 'bg-slate-300'
  }
}

function progressPercent(summary: FollowUpTransportSummaryView): number {
  const total = summary.counts.total
  if (total <= 0) return summary.transportFinished ? 100 : 0
  const done = summary.counts.completed + summary.counts.delivered
  return Math.min(100, Math.round((done / total) * 100))
}

function TransportHero({
  summary,
  action,
}: {
  summary: FollowUpTransportSummaryView
  action?: ReactNode
}) {
  const percent = progressPercent(summary)
  const finished = summary.transportFinished || summary.headlineStatus === 'completed'

  return (
    <section className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-gradient-to-bl from-slate-50 via-white to-sky-50/40">
      <div
        className="pointer-events-none absolute inset-y-0 start-0 w-1.5"
        style={{
          background: finished
            ? 'linear-gradient(180deg, #10b981, #0f766e)'
            : 'linear-gradient(180deg, #0ea5e9, #1e3a5f)',
        }}
      />
      <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-4">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-semibold ring-1 ring-inset ${statusToneClass(summary.headlineStatus)}`}
            >
              {finished ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Truck className="h-3.5 w-3.5 shrink-0" />
              )}
              {summary.headlineLabel}
            </span>
            <span className="text-xs text-slate-500">{summary.transportTypeLabel}</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-700">
            {summary.routeLabel && summary.routeLabel !== '—' ? (
              <span className="inline-flex items-center gap-1 font-medium" dir="ltr">
                <Route className="h-3.5 w-3.5 text-slate-400" />
                {summary.routeLabel}
              </span>
            ) : null}
            {summary.orderNumber ? (
              <span className="font-mono text-xs text-slate-500" dir="ltr">
                {summary.orderNumber}
                {summary.orderStatusLabel ? ` · ${summary.orderStatusLabel}` : ''}
              </span>
            ) : null}
          </div>
        </div>

        <div className="w-full shrink-0 sm:max-w-[220px]">
          <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-800">{summary.unitNoun}</span>
            <span className="font-mono text-slate-500" dir="ltr">
              {percent}%
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-200/80">
            <div
              className={`h-full rounded-full transition-[width] duration-500 ${
                finished ? 'bg-emerald-500' : 'bg-sky-600'
              }`}
              style={{ width: `${percent}%` }}
            />
          </div>
          {summary.countsLine ? (
            <p className="mt-1 truncate text-[11px] text-slate-500">{summary.countsLine}</p>
          ) : null}
          <p className="mt-0.5 text-[11px] text-slate-400">
            
            {t('آخر تحديث')} {formatFollowUpRelativeTime(summary.lastUpdateAt)}
          </p>
          {action ? <div className="mt-2">{action}</div> : null}
        </div>
      </div>
    </section>
  )
}

function MilestoneStrip({
  units,
  expectedDepartureAt,
}: {
  units: FollowUpTransportUnitRow[]
  expectedDepartureAt: string | null
}) {
  const actualStart = units.map((u) => u.actualStartAt).find(Boolean) ?? null
  const inTransit = units.map((u) => u.inTransitAt).find(Boolean) ?? null
  const delivered =
    units
      .map((u) => u.deliveredAt)
      .filter(Boolean)
      .sort((a, b) => new Date(b!).getTime() - new Date(a!).getTime())[0] ?? null
  const completed =
    units
      .map((u) => u.completedAt)
      .filter(Boolean)
      .sort((a, b) => new Date(b!).getTime() - new Date(a!).getTime())[0] ?? null

  const steps = [
    { key: 'expected', label: t('خروج متوقع'), value: expectedDepartureAt },
    { key: 'start', label: t('بدء النقل'), value: actualStart },
    { key: 'transit', label: t('انطلاق'), value: inTransit },
    { key: 'delivered', label: t('تسليم'), value: delivered },
    { key: 'done', label: t('اكتمال'), value: completed },
  ]

  const lastFilled = steps.reduce((acc, step, index) => (step.value ? index : acc), -1)

  return (
    <section className="rounded-xl border border-slate-200/80 bg-white px-2 py-2.5 sm:px-3">
      <ol className="grid grid-cols-2 gap-1 sm:grid-cols-5 sm:gap-0">
        {steps.map((step, index) => {
          const filled = Boolean(step.value)
          const active = index === lastFilled
          return (
            <li key={step.key} className="relative min-w-0 px-1.5 py-1 sm:px-2">
              {index < steps.length - 1 ? (
                <span
                  className={`absolute top-[13px] hidden h-px sm:block ${
                    index < lastFilled ? 'bg-emerald-400' : 'bg-slate-200'
                  }`}
                  style={{ insetInlineStart: '60%', width: '80%' }}
                  aria-hidden
                />
              ) : null}
              <div className="relative flex items-start gap-1.5">
                <span
                  className={`mt-0.5 flex h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-white ${
                    filled ? (active ? 'bg-emerald-500' : 'bg-emerald-400') : 'bg-slate-300'
                  }`}
                />
                <div className="min-w-0">
                  <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                    {t(step.label)}
                  </p>
                  <p
                    className={`truncate font-mono text-[11px] ${
                      filled ? 'font-medium text-slate-800' : 'text-slate-400'
                    }`}
                    dir="ltr"
                  >
                    {filled ? formatFollowUpShortDateTime(step.value) : '—'}
                  </p>
                </div>
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function UnitsPanel({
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

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3 py-2">
        <h3 className="text-sm font-semibold text-slate-800">
          {sea ? t('الحاويات') : t('الرحلات')}
        </h3>
        <span className="text-xs text-slate-500">{units.length.toLocaleString(getDateLocale())}</span>
      </div>

      {units.length === 0 ? (
        <p className="px-3 py-6 text-center text-sm text-slate-500">
          {sea ? t('لا تظهر حاويات النقل بعد.') : t('لا توجد رحلات مسجّلة بعد.')}
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {units.map((unit) => (
            <li key={unit.key} className="relative flex gap-0">
              <span
                className={`w-1 shrink-0 ${unitAccentClass(unit.tone)}`}
                aria-hidden
              />
              <div className="grid min-w-0 flex-1 grid-cols-1 gap-1.5 px-3 py-2.5 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto] sm:items-center sm:gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-slate-900" dir="ltr">
                      {unit.identity}
                    </span>
                    <span
                      className={`inline-flex rounded px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${statusToneClass(
                        unit.tone === 'transit'
                          ? 'in_transit'
                          : unit.tone === 'unplanned'
                            ? 'not_started'
                            : unit.tone
                      )}`}
                    >
                      {unit.statusLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-600">
                    <span className="text-slate-800">{unit.driverName}</span>
                    <span className="mx-1 text-slate-300">·</span>
                    <span className="font-mono" dir="ltr">
                      {unit.vehicleLabel}
                    </span>
                  </p>
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs text-slate-700">
                    <FileCheck2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="font-medium">{unit.podLabel}</span>
                    {unit.hasSignedEvidence ? (
                      <span className="text-[10px] text-emerald-700">{t('موقّع')}</span>
                    ) : null}
                  </div>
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
                        
                        {t('عرض')}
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
                        
                        {t('تنزيل')}
                      </button>
                    </div>
                  ) : null}
                </div>

                <div className="flex items-center gap-1 text-[11px] text-slate-500 sm:justify-end">
                  <Clock3 className="h-3 w-3 shrink-0" />
                  <span className="font-mono" dir="ltr">
                    {formatFollowUpShortDateTime(unit.lastUpdateAt)}
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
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
    <section className="rounded-xl border border-slate-200/80 bg-white">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3 py-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">{t('سجل الحركة')}</h3>
          <p className="text-[11px] text-slate-500">{t('الأحدث أولاً')}</p>
        </div>
        {!denied && events.length > 0 ? (
          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
            {events.length.toLocaleString(getDateLocale())}
          </span>
        ) : null}
      </div>

      <div className="px-3 py-2">
        {denied ? (
          <p className="py-3 text-sm text-slate-500">{t('ليست لديك صلاحية عرض السجل.')}</p>
        ) : events.length === 0 ? (
          <p className="py-3 text-sm text-slate-500">{t('لا توجد أحداث نقل بعد.')}</p>
        ) : (
          <ol className="relative space-y-0 border-s border-slate-200 ms-1.5">
            {visible.map((item) => {
              const container = followUpTransportEventContainer(item, containerByTripId)
              const actor =
                item.actor?.name?.trim() ||
                (item.metadata?.actor_type === 'system' || item.actor_id == null
                  ? t('النظام')
                  : t('مستخدم غير معروف'))
              return (
                <li key={item.id} className="relative pb-3 ps-3 last:pb-1">
                  <span className="absolute start-[-3.5px] top-1.5 h-1.5 w-1.5 rounded-full bg-sky-500 ring-2 ring-white" />
                  <p className="text-[13px] font-medium leading-snug text-slate-800">
                    {followUpTransportEventLabel(item, container)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {container ? (
                      <>
                        <span className="font-mono text-slate-700" dir="ltr">
                          {container}
                        </span>
                        {' · '}
                      </>
                    ) : null}
                    {actor}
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
          <button
            type="button"
            className="mt-1 flex w-full items-center justify-center gap-1 rounded-md py-1.5 text-xs font-medium text-navy-700 hover:bg-slate-50"
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? (
              <>
                
                {t('عرض أقل')} <ChevronUp className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                
                {t('عرض المزيد (')}{(events.length - INITIAL_TIMELINE).toLocaleString(getDateLocale())}){' '}
                <ChevronDown className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        ) : null}
      </div>
    </section>
  )
}

export function FollowUpTransportTab({ shipment }: FollowUpTransportTabProps) {
  const tracking = useFollowUpTransportTracking(shipment)
  const transportNotRequired = isTransportNotRequired(shipment)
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
      <div className="flex h-28 items-center justify-center rounded-xl border border-slate-200 bg-white">
        <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
      </div>
    )
  }

  if (transportNotRequired) {
    return (
      <section className="rounded-xl border border-sky-200 bg-sky-50/70 p-4">
        <h2 className="text-sm font-semibold text-sky-950">{t(TRANSPORT_NOT_REQUIRED_LABEL_AR)}</h2>
        <p className="mt-1 text-sm text-sky-900">
          
          {t('Clearance Only — Transport Not Required. لا يُعرض نقص أمر النقل أو الرحلة أو إثبات التسليم كخطأ لهذه الشحنة.')}
        </p>
      </section>
    )
  }

  return (
    <div className="space-y-2.5 animate-slide-up">
      <TransportHero
        summary={tracking.summary}
        action={
          <HandShipmentToAccountsButton
            shipmentId={shipment.id}
            currentStage={shipment.current_stage}
            transportFinished={tracking.summary.transportFinished}
          />
        }
      />

      {tracking.backendGaps.map((gap) => (
        <p
          key={gap}
          className="rounded-lg border border-amber-200/80 bg-amber-50 px-3 py-1.5 text-xs text-amber-950"
        >
          {gap}
        </p>
      ))}

      <MilestoneStrip
        units={tracking.units}
        expectedDepartureAt={tracking.summary.expectedDepartureAt}
      />

      <div className="grid gap-2.5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <UnitsPanel
          sea={tracking.sea}
          units={tracking.units}
          canDownloadPod={tracking.canDownloadPod}
        />
        <TransportTimeline
          events={tracking.transportEvents}
          denied={tracking.activityDenied}
          containerByTripId={containerByTripId}
        />
      </div>
    </div>
  )
}
