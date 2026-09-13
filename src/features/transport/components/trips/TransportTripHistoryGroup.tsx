import { useMemo, type KeyboardEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, ChevronDown, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { useTransportHistorySeaDetails } from '../../hooks/useTransportTripHistory'
import { useTransportPodsForTrips } from '../../hooks/useTransportPod'
import { useTransportTrips } from '../../hooks/useTransportTrips'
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
  historyVehicleLine,
  seaParentSummary,
  tripParentSummary,
  uniqueTripsById,
  type HistoryModeTone,
  type HistorySeaRow,
  type HistorySummary,
  type TripHistoryGroup,
} from '../../utils/transportTripHistory.helpers'
import { TRIP_MISSING_DELIVERY_PROOF_WARNING } from '../../constants/transportTrip.constants'
import { TransportTripStatusBadge } from './TransportTripStatusBadge'
import type { TransportTrip } from '../../types/transportTrip.type'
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

/** Chevron at RTL start, then parent registry columns. */
const PARENT_GRID =
  'lg:grid lg:grid-cols-[1.75rem_minmax(10rem,1.25fr)_minmax(6.5rem,0.8fr)_minmax(6rem,0.75fr)_minmax(7.5rem,1fr)_minmax(4.5rem,0.55fr)_minmax(8rem,1fr)_minmax(5rem,0.6fr)] lg:items-center lg:gap-x-3'

const SEA_CHILD_GRID =
  'lg:grid lg:grid-cols-[minmax(8rem,1.1fr)_minmax(6rem,0.9fr)_minmax(7rem,1fr)_minmax(7rem,1fr)_minmax(4.5rem,0.55fr)_auto] lg:items-center lg:gap-x-3'

const TRIP_CHILD_GRID =
  'lg:grid lg:grid-cols-[minmax(8rem,1.15fr)_minmax(6rem,0.9fr)_minmax(7rem,1fr)_minmax(7rem,1fr)_auto] lg:items-center lg:gap-x-3'

function LtrValue({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span dir="ltr" className={cn('inline-block [unicode-bidi:isolate]', className)}>
      {children}
    </span>
  )
}

const DETAILS_LINK_CLASS = 'btn-primary btn-sm h-7 px-2.5 text-[11px] font-semibold shadow-none'

function HistoryDetailsLink({ to }: { to: string }) {
  return (
    <Link
      to={to}
      className={DETAILS_LINK_CLASS}
      onClick={(event) => event.stopPropagation()}
    >
      
      {t('تفاصيل')}
    </Link>
  )
}

function HistoryTripNumberLink({
  tripId,
  tripNumber,
}: {
  tripId: number
  tripNumber: string
}) {
  return (
    <Link
      to={`/transport/trips/${tripId}`}
      className="truncate font-mono text-[12.5px] font-semibold text-[#1B4F9C] hover:underline"
      onClick={(event) => event.stopPropagation()}
      title={t('فتح تفاصيل الرحلة')}
    >
      <LtrValue>{tripNumber}</LtrValue>
    </Link>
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

  const modeLabel = historyModeLabel(group.shipmentMode, group.cargoForm, {
    seaContainer: group.seaContainer,
  })
  const modeTone = historyModeTone(group.shipmentMode, group.cargoForm, {
    seaContainer: group.seaContainer,
  })
  const tripSummary = tripParentSummary(group.trips, {
    cargoForm: group.cargoForm,
    shipmentMode: group.shipmentMode,
  })
  const seaSummary = seaContainer && seaRows.length > 0 ? seaParentSummary(seaRows) : null
  const summary: HistorySummary | null = seaContainer ? seaSummary : tripSummary
  const displaySummary = summary ?? (seaContainer ? null : tripSummary)
  const seaSummaryLoading = seaContainer && expanded && seaQuery.isLoading && seaRows.length === 0
  const deliveryProofWarning = groupNeedsDeliveryProofAttention(group)

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onToggle()
    }
  }

  return (
    <article className={cn('border-b border-slate-100 last:border-b-0', expanded && 'bg-slate-50/50')}>
      <div
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        aria-label={`${expanded ? t('طي') : t('عرض')} معاملة ${group.transactionNumber}`}
        className={cn(
          'flex cursor-pointer flex-col gap-2 px-3 py-3 transition-colors lg:min-h-[3.5rem] lg:py-2.5',
          'hover:bg-slate-50/90',
          expanded && 'border-b border-slate-100 bg-white hover:bg-white',
          deliveryProofWarning && 'bg-amber-50/40 hover:bg-amber-50/60',
          PARENT_GRID
        )}
        onClick={onToggle}
        onKeyDown={handleKey}
      >
        <div className="flex items-start justify-between gap-2 lg:contents">
          <ExpandChevron expanded={expanded} className="lg:order-1 lg:justify-self-start" />
          <div className="min-w-0 lg:order-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="break-all text-sm font-bold text-[#1B4F9C] sm:truncate">
                <LtrValue className="font-mono">{group.transactionNumber}</LtrValue>
              </p>
              {deliveryProofWarning ? (
                <span
                  className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800"
                  title={TRIP_MISSING_DELIVERY_PROOF_WARNING}
                >
                  <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden />
                  {TRIP_MISSING_DELIVERY_PROOF_WARNING}
                </span>
              ) : null}
              {modeLabel ? <TypeBadge label={modeLabel} tone={modeTone} className="lg:hidden" /> : null}
            </div>
            <p className="mt-0.5 truncate text-[13px] text-slate-600">{group.clientName}</p>
          </div>
        </div>

        <div className="hidden lg:order-3 lg:flex lg:items-center">
          {modeLabel ? (
            <TypeBadge label={modeLabel} tone={modeTone} />
          ) : (
            <span className="text-[13px] text-slate-300">—</span>
          )}
        </div>

        <div className="lg:order-4">
          <BlFact blNumber={group.blNumber} />
        </div>

        <div className="lg:order-5">
          <RouteFact pickup={group.pickupLabel} delivery={group.deliveryLabel} />
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 lg:contents">
          <div className="lg:order-6">
            <UnitsCell
              summary={displaySummary}
              loading={seaSummaryLoading}
              seaPlaceholder={seaContainer && !displaySummary && !seaSummaryLoading}
            />
          </div>
          <div className="lg:order-7">
            <ProgressCell
              summary={displaySummary}
              loading={seaSummaryLoading}
              fallback={seaContainer ? tripSummary : null}
            />
          </div>
          <div className="lg:order-8">
            <StatusCell
              summary={displaySummary}
              loading={seaSummaryLoading}
              fallback={seaContainer ? tripSummary : null}
              deliveryProofWarning={deliveryProofWarning}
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
        'inline-flex max-w-full truncate rounded-md px-1.5 py-0.5 text-[11px] font-semibold',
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
        expanded && 'bg-slate-100 text-[#1B4F9C]',
        className
      )}
      aria-hidden
    >
      <ChevronDown className={cn('h-4 w-4 transition-transform duration-200', expanded && 'rotate-180')} />
    </span>
  )
}

function BlFact({ blNumber }: { blNumber: string | null }) {
  if (!blNumber) {
    return <span className="hidden text-[13px] text-slate-300 lg:inline">—</span>
  }
  return (
    <p className="break-all text-[12.5px] font-medium text-slate-700 sm:truncate">
      <LtrValue className="font-mono">{blNumber}</LtrValue>
    </p>
  )
}

function RouteFact({ pickup, delivery }: { pickup: string | null; delivery: string | null }) {
  if (!pickup && !delivery) {
    return <span className="hidden text-[13px] text-slate-300 lg:inline">—</span>
  }
  if (pickup && delivery) {
    return (
      <p className="break-words text-[13px] leading-5 text-slate-700 sm:truncate" title={`${pickup} ← ${delivery}`}>
        <span>{pickup}</span>
        <span className="mx-1 text-slate-300">←</span>
        <span>{delivery}</span>
      </p>
    )
  }
  return <p className="truncate text-[13px] text-slate-700">{pickup || delivery}</p>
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
  if (loading) return <div className="h-3.5 w-14 animate-pulse rounded bg-slate-100" />
  if (seaPlaceholder) return <p className="text-[13px] text-slate-400">{t('حاويات')}</p>
  if (!summary) return <span className="text-[13px] text-slate-300">—</span>
  return <p className="whitespace-nowrap text-[13px] font-medium tabular-nums text-slate-700">{summary.unitLabel}</p>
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
  if (loading) return <div className="h-3.5 w-24 animate-pulse rounded bg-slate-100" />
  const source = summary ?? fallback
  if (!source) return <span className="hidden text-[13px] text-slate-300 lg:inline">—</span>

  const done = source.completedCount + source.deliveredCount
  const pct = source.total > 0 ? Math.round((done / source.total) * 100) : 0

  return (
    <div className="min-w-0 space-y-1">
      <p className="truncate text-[12px] tabular-nums text-slate-600">{historyProgressText(source)}</p>
      <div className="h-1 max-w-[9rem] overflow-hidden rounded-full bg-slate-100">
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
  fallback,
  deliveryProofWarning = false,
}: {
  summary: HistorySummary | null
  loading: boolean
  fallback: HistorySummary | null
  deliveryProofWarning?: boolean
}) {
  if (loading) return <div className="h-5 w-16 animate-pulse rounded-full bg-slate-100" />
  const source = summary ?? fallback
  if (!source) return <span className="hidden text-[13px] text-slate-300 lg:inline">—</span>
  const label = historyParentStatusText(source)
  return (
    <div className="flex flex-col items-start gap-0.5">
      <StatusBadge
        variant={deliveryProofWarning ? 'warning' : parentStatusVariant(label)}
        label={label}
      />
    </div>
  )
}

function parentStatusVariant(
  label: string
): 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'navy' {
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

  if (loading) return <ChildrenLoading label={t('جاري تحميل الحاويات')} />

  if (rows.length === 0) {
    return (
      <p className="border-t border-slate-100 bg-slate-50/70 px-3 py-2.5 text-[12px] text-slate-500 sm:px-6 lg:px-10">
        
        {t('لا توجد حاويات مرتبطة بهذه المعاملة')}
      </p>
    )
  }

  return (
    <div className="border-t border-slate-100 bg-slate-50/70 px-3 py-1.5 sm:px-6 lg:px-10">
      <div className="overflow-x-auto rounded-md border border-slate-200/80 bg-white/90">
        <div
          className={cn(
            'hidden border-b border-slate-100 bg-slate-50/90 px-2.5 py-1.5 text-[10px] font-semibold tracking-wide text-slate-400',
            SEA_CHILD_GRID
          )}
        >
          <span>{t('رقم الحاوية')}</span>
          <span>{t('السائق')}</span>
          <span>{t('المركبة')}</span>
          <span>{t('الحالة')}</span>
          <span>POD</span>
          <span>{t('تفاصيل')}</span>
        </div>
        <div className="divide-y divide-slate-100">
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
            const podLabel = unplanned ? t('لا يوجد') : historyPodLabel(pod, true)
            const needsProofWarning =
              !unplanned &&
              !podsLoading &&
              historyNeedsDeliveryProofWarning(
                row.trip?.trip_status,
                row.progressStatus,
                pod
              )
            const orderId = row.transport_order_id || fallbackOrderId
            const detailsTo = row.trip?.trip_id
              ? `/transport/trips/${row.trip.trip_id}`
              : transportContainerWorkspacePath(orderId)

            return (
              <div
                key={row.shipment_container_id}
                className={cn('grid grid-cols-1 gap-1.5 px-2.5 py-1.5', SEA_CHILD_GRID)}
              >
                <div className="min-w-0">
                  <p className="break-all text-[12.5px] font-semibold text-slate-700 sm:truncate">
                    <LtrValue className="font-mono">{containerNumberLabel(row)}</LtrValue>
                  </p>
                  {row.trip?.trip_id && row.trip.trip_number ? (
                    <p className="mt-0.5 truncate text-[11px]">
                      <span className="ms-1 text-[9px] text-slate-400">{t('الرحلة')}</span>
                      <HistoryTripNumberLink
                        tripId={row.trip.trip_id}
                        tripNumber={row.trip.trip_number}
                      />
                    </p>
                  ) : null}
                  {needsProofWarning ? (
                    <p className="mt-0.5 text-[10px] font-medium leading-3 text-amber-700">
                      {TRIP_MISSING_DELIVERY_PROOF_WARNING}
                    </p>
                  ) : null}
                </div>

                <p className="truncate text-[12px] text-slate-600">
                  <span className="ms-1 text-[9px] text-slate-400 lg:hidden">{t('السائق')}</span>
                  {driver}
                </p>

                <p className="truncate text-[11.5px] text-slate-500">
                  <span className="ms-1 text-[9px] text-slate-400 lg:hidden">{t('المركبة')}</span>
                  <LtrValue>{vehicle}</LtrValue>
                </p>

                <div className="[&_.badge]:px-1.5 [&_.badge]:py-0 [&_.badge]:text-[10px]">
                  <ChildStatus label={status} tone={tone} />
                </div>

                <div className="[&_.badge]:px-1.5 [&_.badge]:py-0 [&_.badge]:text-[10px]">
                  <PodBadge
                    label={podLabel}
                    loading={Boolean(!unplanned && podsLoading && row.trip && !pod)}
                    warnMissing={needsProofWarning}
                  />
                </div>

                <div className="lg:justify-self-start">
                  <HistoryDetailsLink to={detailsTo} />
                </div>
              </div>
            )
          })}
        </div>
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
  if (loading) return <ChildrenLoading label={t('جاري تحميل الرحلات')} />

  if (trips.length === 0) {
    return (
      <p className="border-t border-slate-100 bg-slate-50/70 px-3 py-2.5 text-[12px] text-slate-500 sm:px-6 lg:px-10">
        
        {t('لا توجد رحلات مرتبطة بهذه المعاملة')}
      </p>
    )
  }

  return (
    <div className="border-t border-slate-100 bg-slate-50/70 px-3 py-1.5 sm:px-6 lg:px-10">
      <div className="overflow-x-auto rounded-md border border-slate-200/80 bg-white/90">
        <div
          className={cn(
            'hidden border-b border-slate-100 bg-slate-50/90 px-2.5 py-1.5 text-[10px] font-semibold tracking-wide text-slate-400',
            TRIP_CHILD_GRID
          )}
        >
          <span>{t('الرحلة')}</span>
          <span>{t('السائق')}</span>
          <span>{t('المركبة')}</span>
          <span>{t('الحالة')}</span>
          <span>{t('تفاصيل')}</span>
        </div>
        <div className="divide-y divide-slate-100">
          {trips.map((trip) => {
            const driver = historyDriverName(trip)
            const vehicle = historyVehicleLine(trip)
            const cargo = historyCargoSummary(trip)

            return (
              <div key={trip.id} className={cn('grid grid-cols-1 gap-1.5 px-2.5 py-1.5', TRIP_CHILD_GRID)}>
                <div className="min-w-0">
                  <p className="truncate">
                    <HistoryTripNumberLink tripId={trip.id} tripNumber={trip.trip_number} />
                  </p>
                  {cargo ? <p className="mt-0.5 text-[10px] text-slate-500">{cargo}</p> : null}
                </div>
                <p className="truncate text-[12px] text-slate-600">
                  <span className="ms-1 text-[9px] text-slate-400 lg:hidden">{t('السائق')}</span>
                  {driver}
                </p>
                <p className="truncate text-[11.5px] text-slate-500">
                  <span className="ms-1 text-[9px] text-slate-400 lg:hidden">{t('المركبة')}</span>
                  <LtrValue>{vehicle}</LtrValue>
                </p>
                <div className="[&_.badge]:px-1.5 [&_.badge]:py-0 [&_.badge]:text-[10px]">
                  <TransportTripStatusBadge
                    status={trip.status}
                    label={historyTripStatusLabel(trip.status, trip.status_label)}
                  />
                </div>
                <div className="lg:justify-self-start">
                  <HistoryDetailsLink to={`/transport/trips/${trip.id}`} />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function ChildStatus({
  label,
  tone,
}: {
  label: string
  tone: ContainerOperationalTone
}) {
  const variant =
    tone === 'completed' || tone === 'delivered'
      ? 'success'
      : tone === 'cancelled'
        ? 'danger'
        : tone === 'transit' || tone === 'heading'
          ? 'warning'
          : tone === 'planned'
            ? 'navy'
            : 'neutral'

  return <StatusBadge variant={variant} label={label} />
}

function PodBadge({
  label,
  loading,
  warnMissing = false,
}: {
  label: string
  loading: boolean
  warnMissing?: boolean
}) {
  if (loading) {
    return <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />
  }
  return (
    <StatusBadge
      variant={warnMissing ? 'warning' : historyPodVariant(label)}
      label={label}
    />
  )
}

function ChildrenLoading({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/70 px-3 py-2 text-[12px] text-slate-500 sm:px-6 lg:px-10">
      <Loader2 className="h-3 w-3 animate-spin text-navy-700" />
      {label}
    </div>
  )
}
