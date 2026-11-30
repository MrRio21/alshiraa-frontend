import { useMemo, type KeyboardEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, ChevronDown, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { useAuthStore } from '@/store/authStore'
import { useTransportHistorySeaDetails } from '../../hooks/useTransportTripHistory'
import { useTransportPodsForTrips } from '../../hooks/useTransportPod'
import { TRANSPORT_POD_PERMISSIONS } from '../../constants/transportPod.constants'
import {
  containerNumberLabel,
  findWorkspacePod,
  getContainerOperationalTone,
  transportContainerWorkspacePath,
  type ContainerOperationalTone,
} from '../../utils/containerWorkspace.helpers'
import {
  buildHistorySeaRows,
  groupNeedsDeliveryProofAttention,
  historyCargoSummary,
  historyContainerStatusLabel,
  historyDriverName,
  historyModeLabel,
  historyModeTone,
  historyNeedsDeliveryProofWarning,
  historyParentStatusText,
  historyPodLabel,
  historyPodVariant,
  historyProgressText,
  historyTripStatusLabel,
  historyMainSeaRouteKey,
  historySeaRouteDiffers,
  historyVehicleLine,
  seaParentSummary,
  seaParentSummaryFromOrders,
  tripNeedsDeliveryProofAttention,
  tripParentSummary,
  type HistoryModeTone,
  type HistorySeaRow,
  type HistorySummary,
  type TripHistoryGroup,
} from '../../utils/transportTripHistory.helpers'
import { TRIP_MISSING_DELIVERY_PROOF_WARNING } from '../../constants/transportTrip.constants'
import { isYardDestination } from '../../utils/transportMovement.helpers'
import { TransportTripStatusBadge } from './TransportTripStatusBadge'
import type { TransportTrip } from '../../types/transportTrip.type'
import type {
  TransportContainerProgressSummary,
  TransportContainerProgressTrip,
} from '../../types/transportTripContainer.type'
import { t } from '@/i18n/t'

interface TransportTripHistoryGroupProps {
  group: TripHistoryGroup
  expanded: boolean
  onToggle: () => void
}

const MODE_TONE: Record<HistoryModeTone, string> = {
  sea: 'bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-200/80',
  air: 'bg-violet-50 text-violet-800 ring-1 ring-inset ring-violet-200/80',
  land: 'bg-teal-50 text-teal-800 ring-1 ring-inset ring-teal-200/80',
  bulk: 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200/80',
  neutral: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200/80',
}

/**
 * Parent registry grid — shared by the header row and every group row so the
 * columns always line up. RTL: the chevron sits at the start (right).
 */
const PARENT_GRID =
  'lg:grid lg:grid-cols-[2rem_minmax(8.5rem,1fr)_minmax(8rem,1.1fr)_minmax(5.5rem,0.6fr)_minmax(7rem,0.8fr)_minmax(9rem,1.3fr)_minmax(8rem,0.9fr)_minmax(6.5rem,0.7fr)_minmax(5.5rem,0.55fr)] lg:items-center lg:gap-x-4'

const SEA_CHILD_GRID =
  'lg:grid lg:grid-cols-[minmax(7.5rem,0.9fr)_minmax(10rem,1.4fr)_minmax(6.5rem,0.8fr)_minmax(6.5rem,0.9fr)_minmax(6rem,0.8fr)_minmax(6.5rem,0.8fr)_minmax(6rem,0.7fr)_4.5rem] lg:items-center lg:gap-x-4'

const TRIP_CHILD_GRID =
  'lg:grid lg:grid-cols-[minmax(7rem,0.9fr)_minmax(7rem,1fr)_minmax(7rem,1fr)_minmax(7rem,0.9fr)_minmax(7rem,0.9fr)_minmax(6rem,0.7fr)_4.5rem] lg:items-center lg:gap-x-4'

const CHILD_WRAPPER_CLASS =
  'border-t border-slate-100 bg-slate-50/80 px-3 py-3 lg:pe-4 lg:ps-[3.25rem]'

const CHILD_HEADER_CLASS =
  'hidden border-b border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-500'

/** Compact badges inside child rows. */
const CHILD_BADGE_CLASS =
  '[&_.badge]:max-w-full [&_.badge]:whitespace-normal [&_.badge]:px-2 [&_.badge]:py-0.5 [&_.badge]:text-[11px] [&_.badge]:leading-4'

const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

const TIME_FORMAT = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

/** Column headers for the parent registry — rendered once by the list page. */
export function TransportTripHistoryHeader() {
  return (
    <div
      className={cn(
        'hidden',
        PARENT_GRID,
        'border-b border-slate-200 bg-slate-50 px-3 py-2.5 text-[11.5px] font-semibold text-slate-500'
      )}
    >
      <span />
      <span>{t('المعاملة')}</span>
      <span>{t('العميل')}</span>
      <span>{t('نوع النقل')}</span>
      <span>{t('رقم البوليصة')}</span>
      <span>{t('المسار')}</span>
      <span>{t('تقدم النقل')}</span>
      <span>{t('الحالة')}</span>
      <span>{t('آخر تحديث')}</span>
    </div>
  )
}

function LtrValue({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span dir="ltr" className={cn('inline-block [unicode-bidi:isolate]', className)}>
      {children}
    </span>
  )
}

function HistoryDetailsLink({ to }: { to: string }) {
  return (
    <Link
      to={to}
      className="inline-flex h-7 items-center justify-center rounded-md border border-slate-200 bg-white px-2.5 text-[11.5px] font-semibold text-navy-700 transition-colors hover:border-navy-200 hover:bg-navy-50"
      onClick={(event) => event.stopPropagation()}
    >
      {t('تفاصيل')}
    </Link>
  )
}

function HistoryTripNumberLink({ tripId, tripNumber }: { tripId: number; tripNumber: string }) {
  return (
    <Link
      to={`/transport/trips/${tripId}`}
      className="truncate font-mono text-[12.5px] font-semibold text-navy-700 hover:underline"
      onClick={(event) => event.stopPropagation()}
      title={t('فتح تفاصيل الرحلة')}
    >
      <LtrValue>{tripNumber}</LtrValue>
    </Link>
  )
}

function ProofWarningIcon() {
  return (
    <span
      role="img"
      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700"
      title={TRIP_MISSING_DELIVERY_PROOF_WARNING}
      aria-label={TRIP_MISSING_DELIVERY_PROOF_WARNING}
    >
      <AlertTriangle className="h-3 w-3" aria-hidden />
    </span>
  )
}

function EmptyCell() {
  return <span className="text-[13px] text-slate-300">—</span>
}

/** Latest activity timestamp among the group's trips. */
function latestTripActivity(trips: TransportTrip[]): Date | null {
  let latest: number | null = null
  for (const trip of trips) {
    for (const value of [trip.updated_at, trip.completed_at, trip.delivered_at, trip.created_at]) {
      if (!value) continue
      const time = Date.parse(value)
      if (Number.isNaN(time)) continue
      if (latest === null || time > latest) latest = time
    }
  }
  return latest === null ? null : new Date(latest)
}

function ActivityDate({ date, inline = false }: { date: Date | null; inline?: boolean }) {
  if (!date) return <EmptyCell />
  if (inline) {
    return (
      <LtrValue className="text-[12px] tabular-nums text-slate-600">
        {DATE_FORMAT.format(date)} · {TIME_FORMAT.format(date)}
      </LtrValue>
    )
  }
  return (
    <div className="min-w-0 leading-tight">
      <LtrValue className="block text-[12.5px] font-medium tabular-nums text-slate-700">
        {DATE_FORMAT.format(date)}
      </LtrValue>
      <LtrValue className="block text-[11px] tabular-nums text-slate-400">
        {TIME_FORMAT.format(date)}
      </LtrValue>
    </div>
  )
}

/** One container summary per transport order in the group. */
function orderContainerSummaries(trips: TransportTrip[]) {
  const byOrder = new Map<number, TransportContainerProgressSummary | null | undefined>()
  for (const trip of trips) {
    const order = trip.transport_order
    if (order && !byOrder.has(order.id)) byOrder.set(order.id, order.container_summary)
  }
  return [...byOrder.values()]
}

function tripCountLabel(count: number): string {
  if (count === 1) return t('رحلة واحدة')
  if (count === 2) return t('رحلتان')
  return `${count} ${t('رحلات')}`
}

export function TransportTripHistoryGroup({ group, expanded, onToggle }: TransportTripHistoryGroupProps) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canViewContainers = hasPermission('transport-order-containers.index')
  const canViewProgress = hasPermission('transport-order-container-progress.show')
  const seaContainer = group.seaContainer

  // The history API returns every trip of the transaction with its row.
  const trips = group.trips

  const seaQuery = useTransportHistorySeaDetails(seaContainer ? group.orderIds : [], {
    containers: Boolean(expanded && seaContainer && canViewContainers),
    progress: Boolean(expanded && seaContainer && canViewProgress),
  })
  const seaRows = useMemo(
    () => (seaContainer ? buildHistorySeaRows(seaQuery.containers, canViewProgress ? seaQuery.progress : undefined) : []),
    [canViewProgress, seaContainer, seaQuery.containers, seaQuery.progress]
  )

  const modeLabel = historyModeLabel(group.shipmentMode, group.cargoForm, { seaContainer })
  const modeTone = historyModeTone(group.shipmentMode, group.cargoForm, { seaContainer })
  const tripSummary = tripParentSummary(group.trips, {
    cargoForm: group.cargoForm,
    shipmentMode: group.shipmentMode,
  })
  // Sea containers count containers: the loaded rows once expanded, else the
  // per-order container summaries the trips list carries. Trips are only the
  // last fallback (older API without container_summary).
  const seaSummary = seaContainer
    ? (seaRows.length > 0 ? seaParentSummary(seaRows) : null) ??
      seaParentSummaryFromOrders(orderContainerSummaries(group.trips))
    : null
  const summary: HistorySummary = seaSummary ?? tripSummary
  const unitLabel = seaContainer && !seaSummary ? tripCountLabel(tripSummary.total) : summary.unitLabel
  const seaSummaryLoading = seaContainer && expanded && seaQuery.isLoading && seaRows.length === 0
  const deliveryProofWarning = groupNeedsDeliveryProofAttention(group)
  const lastActivity = useMemo(() => latestTripActivity(group.trips), [group.trips])

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onToggle()
    }
  }

  return (
    <article className={cn('min-w-0 border-b border-slate-100 last:border-b-0', expanded && 'bg-slate-50/50')}>
      <div
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        aria-label={`${expanded ? t('طي') : t('عرض')} معاملة ${group.transactionNumber}`}
        className={cn(
          'cursor-pointer border-s-2 border-transparent px-3 py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-navy-300 lg:min-h-[3.75rem] lg:py-2.5',
          'hover:bg-slate-50',
          expanded && 'border-s-navy-600 bg-white hover:bg-white',
          deliveryProofWarning && !expanded && 'border-s-amber-400'
        )}
        onClick={onToggle}
        onKeyDown={handleKey}
      >
        {/* Mobile card */}
        <div className="flex items-start gap-2 lg:hidden">
          <ExpandChevron expanded={expanded} />
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="break-all text-sm font-bold text-navy-700">
                    <LtrValue className="font-mono">{group.transactionNumber}</LtrValue>
                  </p>
                  {deliveryProofWarning ? <ProofWarningIcon /> : null}
                </div>
                <p className="mt-0.5 truncate text-[13px] text-slate-600">{group.clientName}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <StatusCell summary={summary} loading={seaSummaryLoading} deliveryProofWarning={deliveryProofWarning} />
                {modeLabel ? <TypeBadge label={modeLabel} tone={modeTone} /> : null}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-lg bg-slate-50 p-2.5">
              <MobileFact label={t('رقم البوليصة')}>
                {group.blNumber ? (
                  <LtrValue className="font-mono text-[12.5px] font-medium">{group.blNumber}</LtrValue>
                ) : (
                  <EmptyCell />
                )}
              </MobileFact>
              <MobileFact label={t('آخر تحديث')}>
                <ActivityDate date={lastActivity} inline />
              </MobileFact>
              <MobileFact label={t('المسار')} className="col-span-2">
                <RouteFact pickup={group.pickupLabel} delivery={group.deliveryLabel} />
              </MobileFact>
              <MobileFact label={t('تقدم النقل')} className="col-span-2">
                <ProgressCell summary={summary} unitLabel={unitLabel} loading={seaSummaryLoading} />
              </MobileFact>
            </div>
          </div>
        </div>

        {/* Desktop row */}
        <div className={cn('hidden', PARENT_GRID)}>
          <ExpandChevron expanded={expanded} className="justify-self-start" />
          <div className="flex min-w-0 items-center gap-1.5">
            <p className="truncate text-[13.5px] font-bold text-navy-700" title={group.transactionNumber}>
              <LtrValue className="font-mono">{group.transactionNumber}</LtrValue>
            </p>
            {deliveryProofWarning ? <ProofWarningIcon /> : null}
          </div>
          <p className="truncate text-[13px] text-slate-700" title={group.clientName}>
            {group.clientName}
          </p>
          <div className="min-w-0">
            {modeLabel ? <TypeBadge label={modeLabel} tone={modeTone} /> : <EmptyCell />}
          </div>
          <BlFact blNumber={group.blNumber} />
          <RouteFact pickup={group.pickupLabel} delivery={group.deliveryLabel} />
          <ProgressCell summary={summary} unitLabel={unitLabel} loading={seaSummaryLoading} />
          <StatusCell summary={summary} loading={seaSummaryLoading} deliveryProofWarning={deliveryProofWarning} />
          <ActivityDate date={lastActivity} />
        </div>
      </div>

      <div
        className={cn(
          'grid transition-[grid-template-rows] duration-200 ease-out',
          expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
        )}
      >
        <div className="overflow-hidden">
          {expanded ? (
            seaContainer ? (
              <SeaChildren
                rows={seaRows}
                loading={seaQuery.isLoading && seaRows.length === 0}
                fallbackOrderId={group.orderIds[0]}
              />
            ) : (
              <TripChildren trips={trips} loading={false} />
            )
          ) : null}
        </div>
      </div>
    </article>
  )
}

function MobileFact({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('min-w-0', className)}>
      <p className="text-[10.5px] font-medium text-slate-400">{label}</p>
      <div className="mt-0.5 min-w-0 text-[12.5px] text-slate-700">{children}</div>
    </div>
  )
}

function TypeBadge({ label, tone, className }: { label: string; tone: HistoryModeTone; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex max-w-full truncate rounded-md px-2 py-0.5 text-[11.5px] font-semibold',
        MODE_TONE[tone],
        className
      )}
    >
      {label}
    </span>
  )
}

function ExpandChevron({ expanded, className }: { expanded: boolean; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors',
        expanded && 'bg-navy-50 text-navy-700',
        className
      )}
      aria-hidden
    >
      <ChevronDown className={cn('h-4 w-4 transition-transform duration-200', expanded && 'rotate-180')} />
    </span>
  )
}

function BlFact({ blNumber }: { blNumber: string | null }) {
  if (!blNumber) return <EmptyCell />
  return (
    <p className="truncate text-[12.5px] font-medium text-slate-700" title={blNumber}>
      <LtrValue className="font-mono">{blNumber}</LtrValue>
    </p>
  )
}

function RouteFact({ pickup, delivery }: { pickup: string | null; delivery: string | null }) {
  if (!pickup && !delivery) return <EmptyCell />
  if (pickup && delivery) {
    return (
      <div className="min-w-0 text-[12.5px] leading-5" title={`${pickup} ← ${delivery}`}>
        <p className="flex min-w-0 items-baseline gap-1.5 text-slate-700">
          <RouteLabel>{t('من')}</RouteLabel>
          <span className="truncate">{pickup}</span>
        </p>
        <p className="flex min-w-0 items-baseline gap-1.5 text-slate-700">
          <RouteLabel>{t('إلى')}</RouteLabel>
          <span className="truncate">{delivery}</span>
        </p>
      </div>
    )
  }
  return <p className="truncate text-[12.5px] text-slate-700">{pickup || delivery}</p>
}

/** Fixed-width "من / إلى" label so the place names line up and never touch it. */
function RouteLabel({ children }: { children: ReactNode }) {
  return <span className="w-6 shrink-0 text-[10.5px] text-slate-400">{children}:</span>
}

function ProgressCell({
  summary,
  unitLabel,
  loading,
}: {
  summary: HistorySummary
  unitLabel: string
  loading: boolean
}) {
  if (loading) return <div className="h-3.5 w-24 animate-pulse rounded bg-slate-100" />
  if (summary.total <= 0) return <EmptyCell />

  const done = summary.completedCount + summary.deliveredCount
  const pct = Math.round((done / summary.total) * 100)

  return (
    <div className="min-w-0 max-w-[11rem] space-y-1" title={historyProgressText(summary)}>
      <div className="flex items-baseline justify-between gap-2 text-[12px]">
        <span className="truncate text-slate-600">{unitLabel}</span>
        <LtrValue className="shrink-0 font-semibold tabular-nums text-slate-800">
          {done}/{summary.total}
        </LtrValue>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className={cn(
            'h-full rounded-full transition-[width] duration-300',
            pct >= 100 ? 'bg-emerald-500' : pct > 0 ? 'bg-sky-500' : 'bg-slate-300'
          )}
          style={{ width: `${Math.max(pct, pct > 0 ? 8 : 0)}%` }}
        />
      </div>
    </div>
  )
}

function StatusCell({
  summary,
  loading,
  deliveryProofWarning = false,
}: {
  summary: HistorySummary
  loading: boolean
  deliveryProofWarning?: boolean
}) {
  if (loading) return <div className="h-5 w-16 animate-pulse rounded-full bg-slate-100" />
  if (summary.total <= 0) return <EmptyCell />
  const label = historyParentStatusText(summary)
  return <StatusBadge variant={deliveryProofWarning ? 'warning' : parentStatusVariant(label)} label={label} />
}

function parentStatusVariant(label: string): 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'navy' {
  switch (label) {
    case t('مكتملة'):
      return 'success'
    case t('تم التسليم'):
      return 'info'
    case t('قيد التشغيل'):
      return 'navy'
    case t('في الطريق'):
      return 'warning'
    case t('ملغاة'):
      return 'danger'
    case t('مضافة'):
    default:
      return 'neutral'
  }
}

/** POD label for a trip row, from the list payload's pod fields. */
function tripPodLabel(trip: TransportTrip): string | null {
  if (trip.pod_required === false || isYardDestination(trip)) return null
  if (trip.pod_status === 'finalized') return trip.pod_signed === false ? t('بانتظار الإثبات') : t('معتمد')
  if (trip.pod_status === 'draft') return t('مسودة')
  return t('لا يوجد')
}

function SeaChildren({
  rows,
  loading,
  fallbackOrderId,
}: {
  rows: HistorySeaRow[]
  loading: boolean
  fallbackOrderId: number
}) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canViewPod = hasPermission(TRANSPORT_POD_PERMISSIONS.show)

  const tripIds = useMemo(
    () => [...new Set(rows.map((row) => row.trip?.trip_id).filter((id): id is number => Boolean(id)))],
    [rows]
  )
  const { podsByTripId, isLoading: podsLoading } = useTransportPodsForTrips(tripIds, canViewPod)
  const mainRouteKey = useMemo(() => historyMainSeaRouteKey(rows), [rows])

  if (loading) return <ChildrenLoading label={t('جاري تحميل الحاويات')} />

  if (rows.length === 0) {
    return <ChildrenEmpty label={t('لا توجد حاويات مرتبطة بهذه المعاملة')} />
  }

  return (
    <div className={CHILD_WRAPPER_CLASS}>
      <div className="space-y-2 lg:space-y-0 lg:overflow-hidden lg:rounded-lg lg:border lg:border-slate-200 lg:bg-white">
        <div className={cn(CHILD_HEADER_CLASS, SEA_CHILD_GRID)}>
          <span>{t('رقم الحاوية')}</span>
          <span>{t('المسار')}</span>
          <span>{t('الرحلة')}</span>
          <span>{t('السائق')}</span>
          <span>{t('المركبة')}</span>
          <span>{t('الحالة')}</span>
          <span>{t('إثبات التسليم')}</span>
          <span />
        </div>
        <div className="space-y-2 lg:space-y-0 lg:divide-y lg:divide-slate-100">
          {rows.map((row) => {
            const unplanned = !row.trip
            const driver = unplanned ? null : historyDriverName(null, row.trip?.driver?.name)
            const vehicle = unplanned ? null : historyVehicleLine(null, row.trip?.vehicle)
            const status = unplanned
              ? t('بانتظار التجهيز')
              : historyContainerStatusLabel(row.progressStatus, row.trip?.trip_status)
            const tone = getContainerOperationalTone(row.progressStatus, unplanned ? null : row.trip?.trip_status)
            const pod = findWorkspacePod(podsByTripId, row.trip?.trip_id, row.shipment_container_id)
            // A yard leg is not a customer delivery: it has no delivery proof.
            const noProof = unplanned || row.toYard
            const podLabel = noProof ? null : historyPodLabel(pod, true)
            const podLoading = Boolean(!noProof && podsLoading && row.trip && !pod)
            const needsProofWarning =
              !noProof &&
              !podsLoading &&
              historyNeedsDeliveryProofWarning(row.trip?.trip_status, row.progressStatus, pod)
            const orderId = row.transport_order_id || fallbackOrderId
            const detailsTo = row.trip?.trip_id
              ? `/transport/trips/${row.trip.trip_id}`
              : transportContainerWorkspacePath(orderId)
            const containerLabel = containerNumberLabel(row)
            const tripLink =
              row.trip?.trip_id && row.trip.trip_number ? (
                <HistoryTripNumberLink tripId={row.trip.trip_id} tripNumber={row.trip.trip_number} />
              ) : (
                <EmptyCell />
              )
            const podCell = (
              <PodCell label={podLabel} loading={podLoading} warnMissing={needsProofWarning} />
            )
            const routeCell = (
              <SeaRouteCell row={row} differs={historySeaRouteDiffers(row, mainRouteKey)} />
            )

            return (
              <div key={row.shipment_container_id}>
                <div className="min-w-0 rounded-lg border border-slate-200 bg-white p-3 lg:hidden">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-mono text-[13px] font-semibold text-slate-800">
                        <LtrValue>{containerLabel}</LtrValue>
                      </p>
                      <p className="mt-0.5 truncate text-[11.5px]">{tripLink}</p>
                    </div>
                    <HistoryDetailsLink to={detailsTo} />
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2">
                    <MobileFact label={t('المسار')} className="col-span-2">
                      {routeCell}
                    </MobileFact>
                    <MobileFact label={t('السائق')}>
                      <p className="truncate">{driver ?? <EmptyCell />}</p>
                    </MobileFact>
                    <MobileFact label={t('المركبة')}>
                      <p className="truncate">{vehicle ? <LtrValue>{vehicle}</LtrValue> : <EmptyCell />}</p>
                    </MobileFact>
                    <MobileFact label={t('الحالة')}>
                      <div className={CHILD_BADGE_CLASS}>
                        <ChildStatus label={status} tone={tone} />
                      </div>
                    </MobileFact>
                    <MobileFact label={t('إثبات التسليم')}>{podCell}</MobileFact>
                  </div>
                  <OtherMovements movements={row.otherMovements} />
                </div>

                <div className={cn('hidden min-w-0 px-3 py-2 hover:bg-slate-50/70', SEA_CHILD_GRID)}>
                  <p className="truncate text-[12.5px] font-semibold text-slate-800" title={containerLabel}>
                    <LtrValue className="font-mono">{containerLabel}</LtrValue>
                  </p>
                  {routeCell}
                  <p className="min-w-0 truncate">{tripLink}</p>
                  <p className="truncate text-[12.5px] text-slate-700" title={driver ?? undefined}>
                    {driver ?? <EmptyCell />}
                  </p>
                  <p className="truncate text-[12px] text-slate-600">
                    {vehicle ? <LtrValue>{vehicle}</LtrValue> : <EmptyCell />}
                  </p>
                  <div className={CHILD_BADGE_CLASS}>
                    <ChildStatus label={status} tone={tone} />
                  </div>
                  {podCell}
                  <div className="justify-self-end">
                    <HistoryDetailsLink to={detailsTo} />
                  </div>
                </div>
                {row.otherMovements.length > 0 ? (
                  <div className="hidden px-3 pb-2 lg:block">
                    <OtherMovements movements={row.otherMovements} />
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/**
 * The container's other movements under its current one — e.g. the Port →
 * Yard leg beneath the Yard → Customer trip — each linking to its trip.
 */
function OtherMovements({ movements }: { movements: TransportContainerProgressTrip[] }) {
  if (movements.length === 0) return null
  return (
    <div className="mt-2 rounded-md border border-slate-100 bg-slate-50 px-2.5 py-1.5 lg:mt-0">
      <p className="mb-1 text-[10.5px] font-semibold text-slate-500">{t('رحلات أخرى لهذه الحاوية')}</p>
      <ul className="space-y-1">
        {movements.map((movement) => (
          <li
            key={movement.trip_id}
            className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-slate-600"
          >
            {movement.trip_number ? (
              <HistoryTripNumberLink tripId={movement.trip_id} tripNumber={movement.trip_number} />
            ) : null}
            <span className="min-w-0 truncate">
              {movement.pickup_label ?? '—'} ← {movement.delivery_label ?? '—'}
            </span>
            {movement.destination_type && movement.destination_type !== 'customer' ? (
              <span className="shrink-0 rounded bg-violet-100 px-1 text-[10px] font-semibold text-violet-800">
                {t('ساحة')}
              </span>
            ) : null}
            {movement.trip_status ? (
              <TransportTripStatusBadge
                status={movement.trip_status}
                label={historyTripStatusLabel(movement.trip_status)}
              />
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * From / to of one container. Yard moves and routes that differ from the rest
 * of the transaction get a badge so they stand out in the list.
 */
function SeaRouteCell({ row, differs }: { row: HistorySeaRow; differs: boolean }) {
  if (!row.pickupLabel && !row.deliveryLabel) return <EmptyCell />
  return (
    <div
      className="min-w-0 text-[12px] leading-5"
      title={`${row.pickupLabel ?? '—'} ← ${row.deliveryLabel ?? '—'}`}
    >
      <p className="flex min-w-0 items-baseline gap-1.5 text-slate-700">
        <RouteLabel>{t('من')}</RouteLabel>
        <span className="truncate">{row.pickupLabel ?? '—'}</span>
      </p>
      <p className="flex min-w-0 items-baseline gap-1.5 text-slate-700">
        <RouteLabel>{t('إلى')}</RouteLabel>
        <span className={cn('truncate', (row.toYard || differs) && 'font-semibold')}>
          {row.deliveryLabel ?? '—'}
        </span>
        {row.toYard ? (
          <span className="shrink-0 rounded bg-violet-100 px-1 text-[10px] font-semibold text-violet-800">
            {t('ساحة')}
          </span>
        ) : differs ? (
          <span className="shrink-0 rounded bg-amber-100 px-1 text-[10px] font-semibold text-amber-800">
            {t('مسار مختلف')}
          </span>
        ) : null}
      </p>
    </div>
  )
}

function TripChildren({ trips, loading }: { trips: TransportTrip[]; loading: boolean }) {
  if (loading) return <ChildrenLoading label={t('جاري تحميل الرحلات')} />

  if (trips.length === 0) {
    return <ChildrenEmpty label={t('لا توجد رحلات مرتبطة بهذه المعاملة')} />
  }

  return (
    <div className={CHILD_WRAPPER_CLASS}>
      <div className="space-y-2 lg:space-y-0 lg:overflow-hidden lg:rounded-lg lg:border lg:border-slate-200 lg:bg-white">
        <div className={cn(CHILD_HEADER_CLASS, TRIP_CHILD_GRID)}>
          <span>{t('الرحلة')}</span>
          <span>{t('الحمولة')}</span>
          <span>{t('السائق')}</span>
          <span>{t('المركبة')}</span>
          <span>{t('الحالة')}</span>
          <span>{t('إثبات التسليم')}</span>
          <span />
        </div>
        <div className="space-y-2 lg:space-y-0 lg:divide-y lg:divide-slate-100">
          {trips.map((trip) => {
            const driver = historyDriverName(trip)
            const vehicle = historyVehicleLine(trip)
            const cargo = historyCargoSummary(trip)
            const detailsTo = `/transport/trips/${trip.id}`
            const statusBadge = (
              <div className={CHILD_BADGE_CLASS}>
                <TransportTripStatusBadge
                  status={trip.status}
                  label={historyTripStatusLabel(trip.status, trip.status_label)}
                />
              </div>
            )
            const podCell = (
              <PodCell
                label={tripPodLabel(trip)}
                loading={false}
                warnMissing={tripNeedsDeliveryProofAttention(trip)}
              />
            )

            return (
              <div key={trip.id}>
                <div className="min-w-0 rounded-lg border border-slate-200 bg-white p-3 lg:hidden">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate">
                        <HistoryTripNumberLink tripId={trip.id} tripNumber={trip.trip_number} />
                      </p>
                      {cargo ? <p className="mt-0.5 text-[11px] text-slate-500">{cargo}</p> : null}
                    </div>
                    <HistoryDetailsLink to={detailsTo} />
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2">
                    <MobileFact label={t('السائق')}>
                      <p className="truncate">{driver}</p>
                    </MobileFact>
                    <MobileFact label={t('المركبة')}>
                      <p className="truncate">
                        <LtrValue>{vehicle}</LtrValue>
                      </p>
                    </MobileFact>
                    <MobileFact label={t('الحالة')}>{statusBadge}</MobileFact>
                    <MobileFact label={t('إثبات التسليم')}>{podCell}</MobileFact>
                  </div>
                </div>

                <div className={cn('hidden min-w-0 px-3 py-2 hover:bg-slate-50/70', TRIP_CHILD_GRID)}>
                  <p className="min-w-0 truncate">
                    <HistoryTripNumberLink tripId={trip.id} tripNumber={trip.trip_number} />
                  </p>
                  <p className="truncate text-[12px] text-slate-600" title={cargo ?? undefined}>
                    {cargo ?? <EmptyCell />}
                  </p>
                  <p className="truncate text-[12.5px] text-slate-700" title={driver}>
                    {driver}
                  </p>
                  <p className="truncate text-[12px] text-slate-600">
                    <LtrValue>{vehicle}</LtrValue>
                  </p>
                  {statusBadge}
                  {podCell}
                  <div className="justify-self-end">
                    <HistoryDetailsLink to={detailsTo} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function ChildStatus({ label, tone }: { label: string; tone: ContainerOperationalTone }) {
  const variant =
    tone === 'completed' || tone === 'delivered'
      ? 'success'
      : tone === 'cancelled'
        ? 'danger'
        : tone === 'transit' || tone === 'heading' || tone === 'at_yard'
          ? 'warning'
          : tone === 'planned'
            ? 'navy'
            : 'neutral'

  return <StatusBadge variant={variant} label={label} />
}

/** POD badge + warning icon when a completed delivery still lacks its proof. */
function PodCell({
  label,
  loading,
  warnMissing = false,
}: {
  label: string | null
  loading: boolean
  warnMissing?: boolean
}) {
  if (loading) return <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />
  if (!label) return <EmptyCell />
  return (
    <div className={cn('flex min-w-0 items-center gap-1.5', CHILD_BADGE_CLASS)}>
      <StatusBadge variant={warnMissing ? 'warning' : historyPodVariant(label)} label={label} />
      {warnMissing ? <ProofWarningIcon /> : null}
    </div>
  )
}

function ChildrenLoading({ label }: { label: string }) {
  return (
    <div className={cn(CHILD_WRAPPER_CLASS, 'flex items-center gap-2 text-[12px] text-slate-500')}>
      <Loader2 className="h-3.5 w-3.5 animate-spin text-navy-700" />
      {label}
    </div>
  )
}

function ChildrenEmpty({ label }: { label: string }) {
  return <p className={cn(CHILD_WRAPPER_CLASS, 'text-[12px] text-slate-500')}>{label}</p>
}
