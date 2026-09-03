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
  historyPodLabel,
  historyTripStatusLabel,
  historyVehicleLine,
  seaParentSummary,
  tripParentSummary,
  uniqueTripsById,
  type HistorySeaRow,
  type HistorySummary,
  type TripHistoryGroup,
} from '../../utils/transportTripHistory.helpers'
import type { TransportTrip } from '../../types/transportTrip.type'

interface TransportTripHistoryGroupProps {
  group: TripHistoryGroup
  expanded: boolean
  onToggle: () => void
}

const TONE_DOT: Record<ContainerOperationalTone, string> = {
  unplanned: 'bg-slate-300',
  planned: 'bg-slate-400',
  heading: 'bg-[#1B4F9C]',
  transit: 'bg-amber-500',
  delivered: 'bg-emerald-600',
  completed: 'bg-emerald-700',
  cancelled: 'bg-red-500',
}

const PARENT_GRID =
  'lg:grid lg:grid-cols-[minmax(11rem,1.25fr)_auto_minmax(8rem,0.85fr)_minmax(8.5rem,1fr)_minmax(9rem,1fr)_2rem] lg:items-center lg:gap-x-5'
const SEA_CHILD_GRID =
  'lg:grid lg:grid-cols-[minmax(7.5rem,1.05fr)_minmax(9rem,1.25fr)_minmax(7.5rem,0.95fr)_minmax(5.5rem,0.7fr)_auto] lg:items-center lg:gap-x-5'
const TRIP_CHILD_GRID =
  'lg:grid lg:grid-cols-[minmax(8.5rem,1.15fr)_minmax(9rem,1.25fr)_minmax(7.5rem,0.95fr)_auto] lg:items-center lg:gap-x-5'

function LtrValue({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span dir="ltr" className={cn('inline-block [unicode-bidi:isolate]', className)}>
      {children}
    </span>
  )
}

export function TransportTripHistoryGroup({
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

  const modeLabel = historyModeLabel(group.shipmentMode, group.cargoForm)
  const summary = seaContainer
    ? seaRows.length > 0
      ? seaParentSummary(seaRows)
      : null
    : tripParentSummary(trips)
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
        'border-b border-slate-200/80 last:border-b-0',
        expanded && 'bg-slate-50/80'
      )}
    >
      <div
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        aria-label={`${expanded ? 'طي' : 'عرض'} معاملة ${group.transactionNumber}`}
        className={cn(
          'flex cursor-pointer flex-col gap-2 px-3 py-3 transition-colors md:px-4',
          'hover:bg-slate-50',
          expanded && 'border-b border-slate-200/70 bg-white hover:bg-white',
          PARENT_GRID
        )}
        onClick={onToggle}
        onKeyDown={handleKey}
      >
        <div className="flex items-start justify-between gap-2 lg:contents">
          <div className="min-w-0 lg:order-1">
            <p className="text-[16px] font-bold leading-5 tracking-wide text-slate-900">
              <LtrValue className="font-mono">{group.transactionNumber}</LtrValue>
            </p>
            <p className="mt-1 hidden truncate text-[13px] text-slate-600 lg:block">{group.clientName}</p>
            {modeLabel ? (
              <TypeBadge label={modeLabel} className="mt-1.5 lg:hidden" />
            ) : null}
          </div>
          <ExpandChevron expanded={expanded} className="lg:order-6 lg:justify-self-end" />
        </div>

        {modeLabel ? (
          <div className="hidden lg:order-2 lg:block">
            <TypeBadge label={modeLabel} />
          </div>
        ) : (
          <span className="hidden lg:order-2 lg:block" />
        )}

        <p className="truncate text-[13px] text-slate-600 lg:hidden">{group.clientName}</p>

        <div className="lg:order-3">
          <DocumentFacts blNumber={group.blNumber} bayanNumber={group.bayanNumber} />
        </div>
        <div className="lg:order-4">
          <RouteFact pickup={group.pickupLabel} delivery={group.deliveryLabel} />
        </div>
        <div className="lg:order-5">
          <ParentSummary
            summary={summary}
            loading={seaSummaryLoading}
            seaPlaceholder={seaContainer && !summary && !seaSummaryLoading}
          />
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

function TypeBadge({ label, className }: { label: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex max-w-full truncate rounded-md border border-[#1B4F9C]/15 bg-[#1B4F9C]/[0.06] px-2 py-0.5 text-[11px] font-semibold text-[#1B4F9C]',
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
        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-500 shadow-sm transition-colors',
        expanded && 'border-[#1B4F9C]/35 bg-[#1B4F9C]/10 text-[#1B4F9C]',
        className
      )}
    >
      <ChevronDown className={cn('h-4 w-4 transition-transform duration-200', expanded && 'rotate-180')} />
    </span>
  )
}

function DocumentFacts({
  blNumber,
  bayanNumber,
}: {
  blNumber: string | null
  bayanNumber: string | null
}) {
  if (!blNumber && !bayanNumber) {
    return <span className="hidden text-sm text-slate-300 lg:block">—</span>
  }
  return (
    <div className="min-w-0 space-y-0.5">
      {blNumber ? (
        <p className="truncate text-[12px] text-slate-500">
          <span className="ml-1.5 text-[11px] text-slate-400">B/L</span>
          <LtrValue className="font-mono text-[13px] font-semibold text-slate-800">{blNumber}</LtrValue>
        </p>
      ) : null}
      {bayanNumber ? (
        <p className="truncate text-[12px] text-slate-500">
          <span className="ml-1.5 text-[11px] text-slate-400">البيان</span>
          <LtrValue className="font-mono text-[13px] font-semibold text-slate-800">{bayanNumber}</LtrValue>
        </p>
      ) : null}
    </div>
  )
}

function RouteFact({ pickup, delivery }: { pickup: string | null; delivery: string | null }) {
  if (!pickup && !delivery) {
    return <span className="hidden text-sm text-slate-300 lg:block">—</span>
  }
  if (pickup && delivery) {
    return (
      <p className="inline-flex min-w-0 max-w-full items-center gap-1.5 text-sm text-slate-700">
        <span className="truncate">{pickup}</span>
        <span className="shrink-0 text-slate-300" aria-hidden>
          ←
        </span>
        <span className="truncate">{delivery}</span>
      </p>
    )
  }
  return <p className="truncate text-sm text-slate-700">{pickup || delivery}</p>
}

function ParentSummary({
  summary,
  loading,
  seaPlaceholder,
}: {
  summary: HistorySummary | null
  loading: boolean
  seaPlaceholder?: boolean
}) {
  if (loading) {
    return (
      <div className="space-y-1">
        <div className="h-4 w-16 animate-pulse rounded bg-slate-100" />
        <div className="h-3 w-28 animate-pulse rounded bg-slate-100" />
      </div>
    )
  }
  if (seaPlaceholder) {
    return <p className="text-[13px] font-medium text-slate-400">حاويات</p>
  }
  if (!summary) return null
  return (
    <div className="min-w-0">
      <p className="text-sm font-semibold text-slate-800">{summary.unitLabel}</p>
      {summary.parts.length > 0 ? (
        <p className="mt-0.5 text-[12px] leading-5 text-slate-500">{summary.parts.join(' · ')}</p>
      ) : null}
    </div>
  )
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
    return <ChildrenLoading label="جاري تحميل الحاويات" />
  }

  if (rows.length === 0) {
    return <p className="px-8 py-3.5 text-sm text-slate-500">لا توجد حاويات مرتبطة بهذه المعاملة</p>
  }

  return (
    <div className="border-t border-slate-200/80 bg-slate-50/90">
      <div className="mr-3 divide-y divide-slate-200/80 border-r-2 border-[#1B4F9C]/20 bg-white md:mr-6">
        {rows.map((row) => {
          const unplanned = !row.trip
          const driver = historyDriverName(null, row.trip?.driver?.name)
          const vehicle = historyVehicleLine(null, row.trip?.vehicle)
          const status = unplanned
            ? 'لم يتم التخطيط'
            : historyContainerStatusLabel(row.progressStatus, row.trip?.trip_status)
          const tone = getContainerOperationalTone(
            row.progressStatus,
            unplanned ? null : row.trip?.trip_status
          )
          const pod = findWorkspacePod(podsByTripId, row.trip?.trip_id, row.shipment_container_id)
          const podLabel = historyPodLabel(pod, Boolean(row.trip))
          const sizeType = containerSizeTypeLabel(row)
          const orderId = row.transport_order_id || fallbackOrderId

          return (
            <div
              key={row.shipment_container_id}
              className={cn('grid grid-cols-1 gap-2 px-3 py-2.5 md:px-4', SEA_CHILD_GRID)}
            >
              <div className="order-1 min-w-0">
                <p className="truncate text-[16px] font-bold leading-5 tracking-wide text-slate-900">
                  <LtrValue className="font-mono">{containerNumberLabel(row)}</LtrValue>
                </p>
                {sizeType ? (
                  <p className="mt-0.5 text-[11px] font-medium text-slate-500">{sizeType}</p>
                ) : null}
              </div>

              <div className="order-3 min-w-0 text-sm lg:order-2">
                {unplanned ? (
                  <p className="text-[13px] text-slate-400">لم يتم تعيين سائق أو مركبة</p>
                ) : (
                  <div className="space-y-0.5">
                    <p className="truncate">
                      <span className="ml-1.5 text-[10px] text-slate-400">السائق</span>
                      <span className="font-medium text-slate-800">{driver}</span>
                    </p>
                    <p className="truncate">
                      <span className="ml-1.5 text-[10px] text-slate-400">المركبة</span>
                      <LtrValue className="text-[12px] text-slate-600">{vehicle}</LtrValue>
                    </p>
                  </div>
                )}
              </div>

              <div className="order-2 flex items-center gap-1.5 text-[13px] text-slate-700 lg:order-3">
                <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', TONE_DOT[tone])} />
                <span>{status}</span>
              </div>

              <div className="order-4">
                <PodFact label={podLabel} loading={Boolean(podsLoading && row.trip && !pod)} />
              </div>

              <div className="order-5 min-w-0 lg:justify-self-end lg:text-left">
                {row.trip?.trip_id ? (
                  <>
                    <Link
                      to={`/transport/trips/${row.trip.trip_id}`}
                      className="text-[13px] font-medium text-slate-600 hover:text-slate-900 hover:underline"
                      onClick={(event) => event.stopPropagation()}
                    >
                      تفاصيل
                    </Link>
                    {row.trip.trip_number ? (
                      <p className="mt-0.5 text-[10px] text-slate-400">
                        <LtrValue className="font-mono">رحلة {row.trip.trip_number}</LtrValue>
                      </p>
                    ) : null}
                  </>
                ) : (
                  <Link
                    to={transportContainerWorkspacePath(orderId)}
                    className="text-[13px] font-semibold text-[#1B4F9C] hover:underline"
                    onClick={(event) => event.stopPropagation()}
                  >
                    تشغيل الشحنة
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
    return <ChildrenLoading label="جاري تحميل الرحلات" />
  }

  return (
    <div className="border-t border-slate-200/80 bg-slate-50/90">
      <div className="mr-3 divide-y divide-slate-200/80 border-r-2 border-slate-300 bg-white md:mr-6">
        {trips.map((trip) => {
          const driver = historyDriverName(trip)
          const vehicle = historyVehicleLine(trip)
          const status = historyTripStatusLabel(trip.status, trip.status_label)
          const tone = getContainerOperationalTone(trip.status, trip.status)
          const cargo = historyCargoSummary(trip)
          const hasFleet = driver !== '—' || vehicle !== '—'

          return (
            <div
              key={trip.id}
              className={cn('grid grid-cols-1 gap-2 px-3 py-2.5 md:px-4', TRIP_CHILD_GRID)}
            >
              <p className="truncate text-[14px] font-bold text-slate-900">
                <LtrValue className="font-mono">{trip.trip_number}</LtrValue>
              </p>
              <div className="min-w-0 text-sm">
                {hasFleet ? (
                  <div className="space-y-0.5">
                    <p className="truncate">
                      <span className="ml-1.5 text-[10px] text-slate-400">السائق</span>
                      <span className="font-medium text-slate-800">{driver}</span>
                    </p>
                    <p className="truncate">
                      <span className="ml-1.5 text-[10px] text-slate-400">المركبة</span>
                      <LtrValue className="text-[12px] text-slate-600">{vehicle}</LtrValue>
                    </p>
                  </div>
                ) : (
                  <p className="text-[13px] text-slate-400">لم يتم تعيين سائق أو مركبة</p>
                )}
                {cargo ? <p className="mt-0.5 text-[12px] text-slate-500">{cargo}</p> : null}
              </div>
              <div className="flex items-center gap-1.5 text-[13px] text-slate-700">
                <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', TONE_DOT[tone])} />
                <span>{status}</span>
              </div>
              <div className="lg:justify-self-end">
                <Link
                  to={`/transport/trips/${trip.id}`}
                  className="text-[13px] font-medium text-slate-600 hover:text-slate-900 hover:underline"
                  onClick={(event) => event.stopPropagation()}
                >
                  تفاصيل
                </Link>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function PodFact({ label, loading }: { label: string; loading: boolean }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] leading-3 text-slate-400">POD</p>
      {loading ? (
        <span className="mt-0.5 inline-flex items-center gap-1 text-[12px] text-slate-400">
          <Loader2 className="h-3 w-3 animate-spin" />
        </span>
      ) : (
        <p className="text-[13px] text-slate-700">{label}</p>
      )}
    </div>
  )
}

function ChildrenLoading({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 border-t border-slate-200/80 px-8 py-3.5 text-sm text-slate-500">
      <Loader2 className="h-3.5 w-3.5 animate-spin" />
      {label}
    </div>
  )
}
