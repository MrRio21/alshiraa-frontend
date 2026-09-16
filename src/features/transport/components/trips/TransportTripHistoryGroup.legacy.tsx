import { useMemo, type KeyboardEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { useTransportHistorySeaDetails } from '../../hooks/useTransportTripHistory'
import { useTransportPodsForTrips } from '../../hooks/useTransportPod'
import { useTransportTrips } from '../../hooks/useTransportTrips'
import { TRANSPORT_POD_PERMISSIONS } from '../../constants/transportPod.constants'
import {
  containerNumberLabel,
  containerSizeTypeLabel,
  findWorkspacePod,
  getContainerOperationalTone,
  transportContainerWorkspacePath,
  type ContainerOperationalTone,
} from '../../utils/containerWorkspace.helpers'
import {
  buildHistorySeaRows,
  historyCargoSummary,
  historyContainerStatusLabel,
  historyDriverName,
  historyModeLabel,
  historyModeTone,
  historyParentStatusText,
  historyPodLabel,
  historyProgressText,
  historyTripStatusLabel,
  historyVehicleLine,
  seaParentSummary,
  tripParentSummary,
  uniqueTripsById,
  type HistoryModeTone,
  type HistorySeaRow,
  type HistorySummary,
  type TripHistoryGroup,
} from '../../utils/transportTripHistory.helpers'
import type { TransportTrip } from '../../types/transportTrip.type'
import { t } from '@/i18n/t'

interface TransportTripHistoryGroupProps {
  group: TripHistoryGroup
  expanded: boolean
  onToggle: () => void
}

const TONE_DOT: Record<ContainerOperationalTone, string> = {
  unplanned: 'bg-slate-300',
  planned: 'bg-slate-400',
  heading: 'bg-sky-500',
  transit: 'bg-amber-500',
  at_yard: 'bg-sky-600',
  delivered: 'bg-emerald-600',
  completed: 'bg-emerald-700',
  cancelled: 'bg-red-500',
}

const MODE_BADGE: Record<HistoryModeTone, string> = {
  sea: 'border-sky-200/80 bg-sky-50 text-sky-800',
  air: 'border-violet-200/80 bg-violet-50 text-violet-800',
  land: 'border-teal-200/80 bg-teal-50 text-teal-800',
  bulk: 'border-amber-200/80 bg-amber-50 text-amber-900',
  neutral: 'border-slate-200 bg-slate-50 text-slate-600',
}

/** Desktop parent: txn · type · B/L · route · units · progress · status · chevron */
const PARENT_GRID =
  'lg:grid lg:grid-cols-[minmax(9.5rem,1.15fr)_minmax(6.25rem,0.7fr)_minmax(5.75rem,0.7fr)_minmax(7rem,0.95fr)_minmax(4.25rem,0.5fr)_minmax(7.5rem,0.95fr)_minmax(4.25rem,0.5fr)_1.25rem] lg:items-center lg:gap-x-3'

/** Sea child: container · driver · vehicle · status · POD · trip · details */
const SEA_CHILD_GRID =
  'lg:grid lg:grid-cols-[minmax(6.5rem,1fr)_minmax(5rem,0.8fr)_minmax(6rem,0.9fr)_minmax(5.5rem,0.85fr)_minmax(3.75rem,0.5fr)_minmax(5.5rem,0.8fr)_auto] lg:items-center lg:gap-x-3'

/** Non-container child: trip · driver · vehicle · status · details */
const TRIP_CHILD_GRID =
  'lg:grid lg:grid-cols-[minmax(7.5rem,1.1fr)_minmax(5.5rem,0.85fr)_minmax(6.5rem,0.95fr)_minmax(5.5rem,0.85fr)_auto] lg:items-center lg:gap-x-3'

function LtrValue({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span dir="ltr" className={cn('inline-block [unicode-bidi:isolate]', className)}>
      {children}
    </span>
  )
}

/** Previous Trips History group row — paired with TransportTripsListPageLegacy */
export function TransportTripHistoryGroupLegacy({
  group,
  expanded,
  onToggle,
}: TransportTripHistoryGroupProps) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canViewTrips = hasPermission('transport-trips.index')
  const canViewContainers = hasPermission('transport-order-containers.index')
  const canViewProgress = hasPermission('transport-order-container-progress.show')
  const seaContainer = group.seaContainer

  const extraTripsQuery = useTransportTrips(
    group.shipmentId
      ? { shipment_id: group.shipmentId, per_page: 100, sort_by: 'created_at', sort_dir: 'desc' }
      : { transport_order_id: group.orderIds[0], per_page: 100, sort_by: 'created_at', sort_dir: 'desc' },
    Boolean(expanded && !seaContainer && canViewTrips && (group.shipmentId != null || group.orderIds[0] > 0))
  )
  const trips = useMemo(
    () => uniqueTripsById([...group.trips, ...getPaginatedItems(extraTripsQuery.data)]),
    [extraTripsQuery.data, group.trips]
  )

  const seaQuery = useTransportHistorySeaDetails(seaContainer ? group.orderIds : [], {
    containers: Boolean(expanded && seaContainer && canViewContainers),
    progress: Boolean(expanded && seaContainer && canViewProgress),
  })
  const seaRows = useMemo(
    () => (seaContainer ? buildHistorySeaRows(seaQuery.containers, canViewProgress ? seaQuery.progress : undefined) : []),
    [canViewProgress, seaContainer, seaQuery.containers, seaQuery.progress]
  )

  const modeLabel = historyModeLabel(group.shipmentMode, group.cargoForm, {
    seaContainer: group.seaContainer,
  })
  const modeTone = historyModeTone(group.shipmentMode, group.cargoForm, {
    seaContainer: group.seaContainer,
  })
  const tripSummary = tripParentSummary(group.trips)
  const seaSummary = seaContainer && seaRows.length > 0 ? seaParentSummary(seaRows) : null
  const summary: HistorySummary | null = seaContainer ? seaSummary : tripSummary
  const displaySummary = summary ?? (seaContainer ? null : tripSummary)
  const seaSummaryLoading = seaContainer && expanded && seaQuery.isLoading && seaRows.length === 0

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onToggle()
    }
  }

  return (
    <article
      className={cn(
        'border-b border-slate-200 last:border-b-0',
        expanded && 'bg-slate-50/60'
      )}
    >
      <div
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        aria-label={`${expanded ? t('طي') : t('عرض')} معاملة ${group.transactionNumber}`}
        className={cn(
          'flex cursor-pointer flex-col gap-1.5 px-3 py-2 transition-colors duration-100',
          'hover:bg-slate-50/80',
          expanded && 'border-b border-slate-200 bg-white hover:bg-white',
          PARENT_GRID
        )}
        onClick={onToggle}
        onKeyDown={handleKey}
      >
        {/* Mobile / tablet stack */}
        <div className="flex items-start justify-between gap-2 lg:contents">
          <div className="min-w-0 lg:order-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="text-[15px] font-bold leading-5 tracking-wide text-slate-900">
                <LtrValue className="font-mono">{group.transactionNumber}</LtrValue>
              </p>
              {modeLabel ? (
                <TypeBadge label={modeLabel} tone={modeTone} className="lg:hidden" />
              ) : null}
            </div>
            <p className="mt-0.5 truncate text-[12px] text-slate-500 lg:mt-0.5 lg:text-[13px] lg:text-slate-600">
              {group.clientName}
            </p>
          </div>
          <ExpandChevron expanded={expanded} className="lg:order-8 lg:justify-self-end" />
        </div>

        {modeLabel ? (
          <div className="hidden lg:order-2 lg:block">
            <TypeBadge label={modeLabel} tone={modeTone} />
          </div>
        ) : (
          <span className="hidden lg:order-2 lg:block" />
        )}

        <div className="lg:order-3">
          <BlFact blNumber={group.blNumber} bayanNumber={group.bayanNumber} />
        </div>

        <div className="lg:order-4">
          <RouteFact pickup={group.pickupLabel} delivery={group.deliveryLabel} />
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] lg:contents">
          <div className="lg:order-5">
            <UnitsCell
              summary={displaySummary}
              loading={seaSummaryLoading}
              seaPlaceholder={seaContainer && !displaySummary && !seaSummaryLoading}
            />
          </div>
          <div className="lg:order-6">
            <ProgressCell
              summary={displaySummary}
              loading={seaSummaryLoading}
              fallback={seaContainer ? tripSummary : null}
            />
          </div>
          <div className="lg:order-7">
            <StatusCell
              summary={displaySummary}
              loading={seaSummaryLoading}
              fallback={seaContainer ? tripSummary : null}
            />
          </div>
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
              <TripChildren
                trips={trips}
                loading={extraTripsQuery.isLoading && trips.length === 0}
              />
            )
          ) : null}
        </div>
      </div>
    </article>
  )
}

function TypeBadge({
  label,
  tone,
  className,
}: {
  label: string
  tone: HistoryModeTone
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex max-w-full truncate rounded border px-1.5 py-px text-[10px] font-semibold leading-4 tracking-wide',
        MODE_BADGE[tone],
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
        'inline-flex h-6 w-6 shrink-0 items-center justify-center text-slate-400 transition-colors',
        expanded && 'text-slate-700',
        className
      )}
      aria-hidden
    >
      <ChevronDown
        className={cn('h-4 w-4 transition-transform duration-200', expanded && 'rotate-180')}
      />
    </span>
  )
}

function BlFact({
  blNumber,
  bayanNumber,
}: {
  blNumber: string | null
  bayanNumber: string | null
}) {
  if (!blNumber && !bayanNumber) {
    return <span className="hidden text-[12px] text-slate-300 lg:block">—</span>
  }
  return (
    <div className="min-w-0">
      {blNumber ? (
        <p className="truncate text-[12px] text-slate-800">
          <LtrValue className="font-mono font-semibold">{blNumber}</LtrValue>
        </p>
      ) : null}
      {bayanNumber ? (
        <p className="truncate text-[11px] text-slate-500">
          <span className="ms-1 text-[10px] text-slate-400">{t('البيان')}</span>
          <LtrValue className="font-mono">{bayanNumber}</LtrValue>
        </p>
      ) : null}
    </div>
  )
}

function RouteFact({ pickup, delivery }: { pickup: string | null; delivery: string | null }) {
  if (!pickup && !delivery) {
    return <span className="hidden text-[12px] text-slate-300 lg:block">—</span>
  }
  if (pickup && delivery) {
    return (
      <p className="inline-flex min-w-0 max-w-full items-center gap-1 text-[12px] text-slate-700">
        <span className="truncate">{pickup}</span>
        <span className="shrink-0 text-slate-300" aria-hidden>
          →
        </span>
        <span className="truncate">{delivery}</span>
      </p>
    )
  }
  return <p className="truncate text-[12px] text-slate-700">{pickup || delivery}</p>
}

function UnitsCell({
  summary,
  loading,
  seaPlaceholder,
}: {
  summary: HistorySummary | null
  loading: boolean
  seaPlaceholder?: boolean
}) {
  if (loading) {
    return <div className="h-3.5 w-14 animate-pulse rounded bg-slate-100" />
  }
  if (seaPlaceholder) {
    return <p className="text-[12px] font-medium text-slate-400">{t('حاويات')}</p>
  }
  if (!summary) return <span className="text-[12px] text-slate-300">—</span>
  return <p className="text-[12px] font-semibold tabular-nums text-slate-800">{summary.unitLabel}</p>
}

function ProgressCell({
  summary,
  loading,
  fallback,
}: {
  summary: HistorySummary | null
  loading: boolean
  fallback: HistorySummary | null
}) {
  if (loading) {
    return <div className="h-3.5 w-20 animate-pulse rounded bg-slate-100" />
  }
  const source = summary ?? fallback
  if (!source) return <span className="hidden text-[12px] text-slate-300 lg:inline">—</span>
  return (
    <p className="truncate text-[12px] tabular-nums leading-4 text-slate-600">
      {historyProgressText(source)}
    </p>
  )
}

function StatusCell({
  summary,
  loading,
  fallback,
}: {
  summary: HistorySummary | null
  loading: boolean
  fallback: HistorySummary | null
}) {
  if (loading) {
    return <div className="h-3.5 w-12 animate-pulse rounded bg-slate-100" />
  }
  const source = summary ?? fallback
  if (!source) return <span className="hidden text-[12px] text-slate-300 lg:inline">—</span>
  const label = historyParentStatusText(source)
  return <p className="text-[12px] font-medium text-slate-700">{label}</p>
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

  if (loading) {
    return <ChildrenLoading label={t('جاري تحميل الحاويات')} />
  }

  if (rows.length === 0) {
    return <p className="px-4 py-3 text-[12px] text-slate-500">{t('لا توجد حاويات مرتبطة بهذه المعاملة')}</p>
  }

  return (
    <div className="border-t border-slate-200 bg-slate-50/70">
      <div className="hidden border-b border-slate-200/80 bg-slate-50 px-3 py-1.5 text-[10px] font-medium text-slate-400 lg:grid lg:grid-cols-[minmax(6.5rem,1fr)_minmax(5rem,0.8fr)_minmax(6rem,0.9fr)_minmax(5.5rem,0.85fr)_minmax(3.75rem,0.5fr)_minmax(5.5rem,0.8fr)_auto] lg:gap-x-3">
        <span>{t('الحاوية')}</span>
        <span>{t('السائق')}</span>
        <span>{t('المركبة')}</span>
        <span>{t('الحالة')}</span>
        <span>POD</span>
        <span>{t('الرحلة')}</span>
        <span className="text-end">{t('التفاصيل')}</span>
      </div>
      <div className="divide-y divide-slate-100 bg-white">
        {rows.map((row) => {
          const unplanned = !row.trip
          const driver = unplanned ? '—' : historyDriverName(null, row.trip?.driver?.name)
          const vehicle = unplanned ? '—' : historyVehicleLine(null, row.trip?.vehicle)
          const status = unplanned
            ? t('لم يتم التخطيط')
            : historyContainerStatusLabel(row.progressStatus, row.trip?.trip_status)
          const tone = getContainerOperationalTone(
            row.progressStatus,
            unplanned ? null : row.trip?.trip_status
          )
          const pod = findWorkspacePod(podsByTripId, row.trip?.trip_id, row.shipment_container_id)
          const podLabel = unplanned
            ? '—'
            : historyPodLabel(pod, true)
          const sizeType = containerSizeTypeLabel(row)
          const orderId = row.transport_order_id || fallbackOrderId
          const tripNumber = row.trip?.trip_number?.trim() || null

          return (
            <div
              key={row.shipment_container_id}
              className={cn('grid grid-cols-1 gap-1.5 px-3 py-2', SEA_CHILD_GRID)}
            >
              <div className="order-1 min-w-0">
                <p className="truncate text-[14px] font-bold leading-5 tracking-wide text-slate-900">
                  <LtrValue className="font-mono">{containerNumberLabel(row)}</LtrValue>
                </p>
                {sizeType ? (
                  <p className="mt-px text-[10px] font-medium text-slate-400">{sizeType}</p>
                ) : null}
              </div>

              <div className="order-3 min-w-0 lg:order-2">
                <p className="truncate text-[12px] text-slate-700">
                  <span className="ms-1 text-[10px] text-slate-400 lg:hidden">{t('السائق')}</span>
                  {driver}
                </p>
              </div>

              <div className="order-4 min-w-0 lg:order-3">
                <p className="truncate text-[12px] text-slate-600">
                  <span className="ms-1 text-[10px] text-slate-400 lg:hidden">{t('المركبة')}</span>
                  <LtrValue>{vehicle}</LtrValue>
                </p>
              </div>

              <div className="order-2 flex items-center gap-1.5 text-[12px] text-slate-700 lg:order-4">
                <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', TONE_DOT[tone])} />
                <span className="truncate">{status}</span>
              </div>

              <div className="order-5 min-w-0 lg:order-5">
                <PodFact
                  label={podLabel}
                  loading={Boolean(!unplanned && podsLoading && row.trip && !pod)}
                  muted={unplanned}
                />
              </div>

              <div className="order-6 min-w-0 lg:order-6">
                {tripNumber ? (
                  <p className="truncate text-[11px] text-slate-400">
                    <LtrValue className="font-mono">{tripNumber}</LtrValue>
                  </p>
                ) : (
                  <span className="text-[12px] text-slate-300">—</span>
                )}
              </div>

              <div className="order-7 min-w-0 lg:order-7 lg:justify-self-end lg:text-end">
                {row.trip?.trip_id ? (
                  <Link
                    to={`/transport/trips/${row.trip.trip_id}`}
                    className="text-[12px] font-medium text-slate-500 hover:text-slate-800 hover:underline"
                    onClick={(event) => event.stopPropagation()}
                  >
                    
                    {t('عرض')}
                  </Link>
                ) : (
                  <Link
                    to={transportContainerWorkspacePath(orderId)}
                    className="text-[12px] font-medium text-slate-600 hover:text-slate-900 hover:underline"
                    onClick={(event) => event.stopPropagation()}
                  >
                    
                    {t('تشغيل')}
                  </Link>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function TripChildren({
  trips,
  loading,
}: {
  trips: TransportTrip[]
  loading: boolean
}) {
  if (loading) {
    return <ChildrenLoading label={t('جاري تحميل الرحلات')} />
  }

  return (
    <div className="border-t border-slate-200 bg-slate-50/70">
      <div className="hidden border-b border-slate-200/80 bg-slate-50 px-3 py-1.5 text-[10px] font-medium text-slate-400 lg:grid lg:grid-cols-[minmax(7.5rem,1.1fr)_minmax(5.5rem,0.85fr)_minmax(6.5rem,0.95fr)_minmax(5.5rem,0.85fr)_auto] lg:gap-x-3">
        <span>{t('الرحلة')}</span>
        <span>{t('السائق')}</span>
        <span>{t('المركبة')}</span>
        <span>{t('الحالة')}</span>
        <span className="text-end">{t('التفاصيل')}</span>
      </div>
      <div className="divide-y divide-slate-100 bg-white">
        {trips.map((trip) => {
          const driver = historyDriverName(trip)
          const vehicle = historyVehicleLine(trip)
          const status = historyTripStatusLabel(trip.status, trip.status_label)
          const tone = getContainerOperationalTone(trip.status, trip.status)
          const cargo = historyCargoSummary(trip)

          return (
            <div
              key={trip.id}
              className={cn('grid grid-cols-1 gap-1.5 px-3 py-2', TRIP_CHILD_GRID)}
            >
              <div className="min-w-0">
                <p className="truncate text-[13px] font-bold text-slate-900">
                  <LtrValue className="font-mono">{trip.trip_number}</LtrValue>
                </p>
                {cargo ? <p className="mt-px text-[11px] text-slate-400">{cargo}</p> : null}
              </div>
              <p className="truncate text-[12px] text-slate-700">
                <span className="ms-1 text-[10px] text-slate-400 lg:hidden">{t('السائق')}</span>
                {driver}
              </p>
              <p className="truncate text-[12px] text-slate-600">
                <span className="ms-1 text-[10px] text-slate-400 lg:hidden">{t('المركبة')}</span>
                <LtrValue>{vehicle}</LtrValue>
              </p>
              <div className="flex items-center gap-1.5 text-[12px] text-slate-700">
                <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', TONE_DOT[tone])} />
                <span className="truncate">{status}</span>
              </div>
              <div className="lg:justify-self-end">
                <Link
                  to={`/transport/trips/${trip.id}`}
                  className="text-[12px] font-medium text-slate-500 hover:text-slate-800 hover:underline"
                  onClick={(event) => event.stopPropagation()}
                >
                  
                  {t('عرض')}
                </Link>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function PodFact({
  label,
  loading,
  muted,
}: {
  label: string
  loading: boolean
  muted?: boolean
}) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] leading-3 text-slate-400 lg:hidden">POD</p>
      {loading ? (
        <span className="mt-0.5 inline-flex items-center gap-1 text-[12px] text-slate-400">
          <Loader2 className="h-3 w-3 animate-spin" />
        </span>
      ) : (
        <p className={cn('text-[12px]', muted ? 'text-slate-300' : 'text-slate-700')}>{label}</p>
      )}
    </div>
  )
}

function ChildrenLoading({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 border-t border-slate-200 px-4 py-2.5 text-[12px] text-slate-500">
      <Loader2 className="h-3.5 w-3.5 animate-spin" />
      {label}
    </div>
  )
}
