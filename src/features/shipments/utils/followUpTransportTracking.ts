import type { TransportOrder } from '@/features/transport/types/transportOrder.type'
import type { TransportOrderContainer } from '@/features/transport/types/transportOrder.type'
import type { TransportPod } from '@/features/transport/types/transportPod.type'
import type { TransportTrip } from '@/features/transport/types/transportTrip.type'
import type {
  TransportContainerProgress,
  TransportContainerProgressSummary,
} from '@/features/transport/types/transportTripContainer.type'
import type { TransportWorkQueueItem } from '@/features/transport/types/transportWorkQueue.type'
import { getTransportOrderStatusLabel } from '@/features/transport/constants/transportOrder.constants'
import {
  buildContainerWorkspaceRows,
  findOrderWorkspacePod,
  findWorkspacePod,
  getContainerOperationalTone,
  type ContainerOperationalTone,
} from '@/features/transport/utils/containerWorkspace.helpers'
import {
  formatPlanningPointLabel,
  formatTransportCityName,
} from '@/features/transport/utils/transportOrder.helpers'
import { hasSignedPod } from '@/features/transport/utils/transportPod.helpers'
import { latestTripExecutionTimestamp } from '@/features/transport/utils/transportTrip.helpers'
import { formatWorkQueueShipmentType } from '@/features/transport/components/work-queue/workQueuePresentation'
import type {
  Shipment,
  ShipmentTransportSummary,
  ShipmentTransportSummaryContainer,
} from '../types/shipment.type'
import {
  FOLLOW_UP_TRANSPORT_STATUS_LABEL,
  followUpDriverName,
  followUpPodLabel,
  followUpPodState,
  followUpUnitStatusLabel,
  followUpVehicleLabel,
  toneToFollowUpStatus,
  type FollowUpTransportStatus,
} from './followUpTransportLabels'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

export interface FollowUpTransportUnitRow {
  key: string
  identity: string
  identityKind: 'container' | 'trip'
  driverName: string
  vehicleLabel: string
  statusLabel: string
  tone: ContainerOperationalTone
  podLabel: string
  hasSignedEvidence: boolean
  pod: TransportPod | null
  tripId: number | null
  orderId: number | null
  shipmentContainerId: number | null
  lastUpdateAt: string | null
  actualStartAt: string | null
  inTransitAt: string | null
  deliveredAt: string | null
  completedAt: string | null
}

export interface FollowUpTransportCounts {
  total: number
  completed: number
  inTransit: number
  heading: number
  delivered: number
  planned: number
  unplanned: number
  cancelled: number
  atYard: number
}

export interface FollowUpTransportSummaryView {
  headlineStatus: FollowUpTransportStatus
  headlineLabel: string
  transportTypeLabel: string
  routeLabel: string
  expectedDepartureAt: string | null
  orderNumber: string | null
  orderStatusLabel: string | null
  unitNoun: string
  counts: FollowUpTransportCounts
  countsLine: string
  lastUpdateAt: string | null
  transportFinished: boolean
}

export interface FollowUpTransportRouteView {
  pickupCity: string | null
  pickupLocation: string | null
  pickupUrl: string | null
  deliveryCity: string | null
  deliveryLocation: string | null
  deliveryUrl: string | null
  receiverName: string | null
}

function maxIso(...values: Array<string | null | undefined>): string | null {
  const stamps = values.filter((value): value is string => Boolean(value))
  if (stamps.length === 0) return null
  return stamps.reduce((latest, current) =>
    new Date(current).getTime() > new Date(latest).getTime() ? current : latest
  )
}

function countFromTones(tones: ContainerOperationalTone[]): FollowUpTransportCounts {
  const counts: FollowUpTransportCounts = {
    total: tones.length,
    completed: 0,
    inTransit: 0,
    heading: 0,
    delivered: 0,
    planned: 0,
    unplanned: 0,
    cancelled: 0,
    atYard: 0,
  }
  for (const tone of tones) {
    switch (tone) {
      case 'completed':
        counts.completed += 1
        break
      case 'transit':
        counts.inTransit += 1
        break
      case 'heading':
        counts.heading += 1
        break
      case 'delivered':
        counts.delivered += 1
        break
      case 'planned':
        counts.planned += 1
        break
      case 'cancelled':
        counts.cancelled += 1
        break
      case 'at_yard':
        counts.atYard += 1
        break
      default:
        counts.unplanned += 1
    }
  }
  return counts
}

function countsFromProgressSummary(
  summary: TransportContainerProgressSummary | undefined,
  fallbackTotal: number
): FollowUpTransportCounts {
  if (!summary) {
    return {
      total: fallbackTotal,
      completed: 0,
      inTransit: 0,
      heading: 0,
      delivered: 0,
      planned: 0,
      unplanned: fallbackTotal,
      cancelled: 0,
      atYard: 0,
    }
  }
  return {
    total: summary.total_containers || fallbackTotal,
    completed: summary.completed_containers ?? 0,
    inTransit: summary.moving_containers ?? 0,
    heading: 0,
    delivered: summary.delivered_containers ?? 0,
    planned: (summary.planned_containers ?? 0) + (summary.assigned_containers ?? 0),
    unplanned: summary.unplanned_containers ?? 0,
    cancelled: 0,
    atYard: summary.at_yard_containers ?? 0,
  }
}

function formatCountsLine(counts: FollowUpTransportCounts, sea: boolean): string {
  const parts: string[] = []
  if (counts.completed > 0) parts.push(`${counts.completed} مكتملة`)
  if (counts.delivered > 0) parts.push(`${counts.delivered} تم التسليم`)
  if (counts.inTransit > 0) parts.push(`${counts.inTransit} في الطريق`)
  if (counts.atYard > 0) parts.push(`${counts.atYard} في الساحة`)
  if (counts.heading > 0) parts.push(`${counts.heading} جاري التوجه`)
  if (counts.planned > 0) parts.push(`${counts.planned} مخططة`)
  if (counts.unplanned > 0) {
    parts.push(sea ? `${counts.unplanned} غير مخططة` : `${counts.unplanned} غير مخططة`)
  }
  if (counts.cancelled > 0) parts.push(`${counts.cancelled} ملغاة`)
  return parts.join(' · ')
}

function deriveHeadline(
  order: TransportOrder | null,
  tones: ContainerOperationalTone[]
): FollowUpTransportStatus {
  if (order?.status === 'cancelled') return 'cancelled'
  if (order?.status === 'completed') return 'completed'
  if (tones.length === 0) return order ? 'planned' : 'not_started'

  const unique = new Set(tones.filter((tone) => tone !== 'cancelled'))
  if (unique.size === 0) return 'cancelled'
  if (unique.size === 1) {
    return toneToFollowUpStatus([...unique][0])
  }

  const active = tones.some(
    (tone) =>
      tone === 'heading' ||
      tone === 'transit' ||
      tone === 'at_yard' ||
      tone === 'delivered' ||
      tone === 'completed' ||
      tone === 'planned'
  )
  const hasUnplanned = tones.some((tone) => tone === 'unplanned')
  if (active && (hasUnplanned || unique.size > 1)) return 'in_operation'

  if (tones.every((tone) => tone === 'completed')) return 'completed'
  if (tones.every((tone) => tone === 'delivered' || tone === 'completed')) return 'delivered'
  return 'in_operation'
}

function orderRouteLabel(order: TransportOrder | null): string {
  if (!order) return '—'
  const pickup =
    formatTransportCityName(order.pickup?.city ?? order.pickup_city) ||
    formatPlanningPointLabel(order.pickup, order.pickup_city)
  const delivery =
    formatTransportCityName(order.delivery?.city ?? order.delivery_city) ||
    formatPlanningPointLabel(order.delivery, order.delivery_city)
  if ((!pickup || pickup === '—') && (!delivery || delivery === '—')) return '—'
  return `${pickup && pickup !== '—' ? pickup : '—'} → ${delivery && delivery !== '—' ? delivery : '—'}`
}

export function buildFollowUpTransportRoute(
  order: TransportOrder | null,
  workItem?: TransportWorkQueueItem | null,
  deliveryDetails?: {
    delivery_city?: { name_ar?: string | null; name_en?: string | null; name?: string | null } | null
    location_url?: string | null
    recipient_name?: string | null
  } | null
): FollowUpTransportRouteView {
  const pickupCity =
    formatTransportCityName(order?.pickup?.city ?? order?.pickup_city) ||
    workItem?.port_of_entry?.city?.name_ar ||
    workItem?.port_of_entry?.name_ar ||
    null
  const pickupLocation =
    order?.pickup?.location?.name?.trim() ||
    order?.pickup?.location?.name_ar?.trim() ||
    workItem?.port_of_entry?.name_ar?.trim() ||
    null
  const pickupUrl = order?.pickup?.location_url?.trim() || order?.pickup_location_url?.trim() || null

  const deliveryCity =
    formatTransportCityName(order?.delivery?.city ?? order?.delivery_city) ||
    workItem?.delivery?.delivery_city?.name_ar ||
    deliveryDetails?.delivery_city?.name_ar ||
    deliveryDetails?.delivery_city?.name ||
    null
  const deliveryLocation =
    order?.delivery?.location?.name?.trim() ||
    order?.delivery?.location?.name_ar?.trim() ||
    null
  const deliveryUrl =
    order?.delivery?.location_url?.trim() ||
    order?.location_url?.trim() ||
    workItem?.delivery?.location_url?.trim() ||
    deliveryDetails?.location_url?.trim() ||
    null
  const receiverName =
    order?.delivery?.receiver_name?.trim() ||
    order?.receiver_name?.trim() ||
    workItem?.delivery?.recipient_name?.trim() ||
    deliveryDetails?.recipient_name?.trim() ||
    null

  return {
    pickupCity,
    pickupLocation,
    pickupUrl,
    deliveryCity,
    deliveryLocation,
    deliveryUrl,
    receiverName,
  }
}

/** Prefer order-container list; if empty (common after completion), use progress rows. */
export function resolveFollowUpSeaContainerSource(
  orderId: number,
  containers: TransportOrderContainer[],
  progress?: TransportContainerProgress | null
): TransportOrderContainer[] {
  if (containers.length > 0) return containers
  const rows = progress?.containers ?? []
  if (rows.length === 0) return []
  return rows.map((row) => ({
    id: row.shipment_container_id,
    transport_order_id: orderId,
    shipment_container_id: row.shipment_container_id,
    container_number: row.container_number ?? null,
    created_at: '',
    updated_at: '',
  }))
}

export function buildFollowUpUnitsFromShipmentSummary(
  shipment: Shipment,
  summary: ShipmentTransportSummary | null | undefined
): FollowUpTransportUnitRow[] {
  if (!summary) return []

  const sea =
    summary.sea_container === true ||
    (shipment.shipment_mode === 'sea' && shipment.cargo_form === 'container')
  const orderId = summary.order?.id ?? null

  if (sea) {
    const rows = summary.container_progress?.containers ?? []
    if (rows.length > 0) {
      return rows.map((row) => unitFromSummaryContainer(row, orderId))
    }
    const fallback = shipment.containers ?? []
    if (fallback.length === 0) return []
    const allDone =
      (summary.completed_containers ?? 0) > 0 &&
      summary.completed_containers === (summary.total_containers ?? fallback.length)
    return fallback.map((container) => ({
      key: `container:${container.id}`,
      identity: container.container_number?.trim() || `#${container.id}`,
      identityKind: 'container' as const,
      driverName: '—',
      vehicleLabel: '—',
      statusLabel: allDone
        ? t(FOLLOW_UP_TRANSPORT_STATUS_LABEL.completed)
        : t('لم يتم التخطيط'),
      tone: (allDone ? 'completed' : 'unplanned') as ContainerOperationalTone,
      podLabel: '—',
      hasSignedEvidence: false,
      pod: null,
      tripId: null,
      orderId,
      shipmentContainerId: container.id,
      lastUpdateAt: summary.latest_status_time ?? null,
      actualStartAt: null,
      inTransitAt: null,
      deliveredAt: null,
      completedAt: allDone ? summary.latest_status_time ?? null : null,
    }))
  }

  const trips = summary.trips ?? []
  return trips
    .filter((trip) => trip.status !== 'cancelled')
    .map((trip) => {
      const tone = getContainerOperationalTone(trip.status ?? 'planned', trip.status)
      return {
        key: `trip:${trip.id}`,
        identity: trip.trip_number,
        identityKind: 'trip' as const,
        driverName: followUpDriverName(trip.driver),
        vehicleLabel: followUpVehicleLabel(trip.vehicle),
        statusLabel: followUpUnitStatusLabel(trip.status ?? 'planned', trip.status),
        tone,
        podLabel: followUpPodLabel(followUpPodState(null, trip.status, trip.pod_status)),
        hasSignedEvidence: trip.pod_status === 'finalized',
        pod: null,
        tripId: trip.id,
        orderId: trip.transport_order_id ?? orderId,
        shipmentContainerId: null,
        lastUpdateAt: maxIso(
          trip.completed_at,
          trip.delivered_at,
          trip.port_exited_at,
          trip.actual_start_at,
          trip.updated_at
        ),
        actualStartAt: trip.actual_start_at ?? null,
        inTransitAt: trip.port_exited_at ?? null,
        deliveredAt: trip.delivered_at ?? null,
        completedAt: trip.completed_at ?? null,
      }
    })
}

function unitFromSummaryContainer(
  row: ShipmentTransportSummaryContainer,
  orderId: number | null
): FollowUpTransportUnitRow {
  const trip = row.trip
  const tripStatus = trip?.trip_status ?? null
  const tone = getContainerOperationalTone(row.status, tripStatus)
  const podState = followUpPodState(null, tripStatus, trip?.pod_status)
  return {
    key: `container:${row.shipment_container_id}`,
    identity: row.container_number?.trim() || `#${row.shipment_container_id}`,
    identityKind: 'container',
    driverName: followUpDriverName(trip?.driver),
    vehicleLabel: followUpVehicleLabel(trip?.vehicle),
    statusLabel: followUpUnitStatusLabel(row.status, tripStatus),
    tone,
    podLabel: followUpPodLabel(podState),
    hasSignedEvidence: trip?.pod_status === 'finalized',
    pod: null,
    tripId: trip?.trip_id ?? null,
    orderId,
    shipmentContainerId: row.shipment_container_id,
    lastUpdateAt: maxIso(trip?.delivered_at, trip?.actual_start_at, trip?.port_exited_at),
    actualStartAt: trip?.actual_start_at ?? null,
    inTransitAt: trip?.port_exited_at ?? null,
    deliveredAt: trip?.delivered_at ?? null,
    completedAt: tripStatus === 'completed' ? trip?.delivered_at ?? null : null,
  }
}

export function buildFollowUpSummaryFromShipment(args: {
  shipment: Shipment
  units: FollowUpTransportUnitRow[]
}): FollowUpTransportSummaryView {
  const summary = args.shipment.transport_summary
  const sea =
    summary?.sea_container === true ||
    (args.shipment.shipment_mode === 'sea' && args.shipment.cargo_form === 'container')
  const tones = args.units.map((unit) => unit.tone)
  const orderStatus = summary?.order?.status ?? null
  const syntheticOrder =
    summary?.order != null
      ? ({
          id: summary.order.id,
          order_number: summary.order.order_number ?? '',
          status: (orderStatus ?? 'draft') as TransportOrder['status'],
          status_label:
            summary.order.status_label ||
            (orderStatus ? getTransportOrderStatusLabel(orderStatus) : undefined),
        } as TransportOrder)
      : null

  const counts =
    sea && tones.length === 0
      ? {
          total: summary?.total_containers ?? 0,
          completed: summary?.completed_containers ?? 0,
          inTransit: summary?.moving_containers ?? 0,
          heading: 0,
          delivered: summary?.delivered_containers ?? 0,
          planned:
            (summary?.planned_containers ?? 0) + (summary?.assigned_containers ?? 0),
          unplanned: summary?.unplanned_containers ?? 0,
          cancelled: 0,
          atYard: summary?.at_yard_containers ?? 0,
        }
      : countFromTones(tones)

  let headlineStatus = deriveHeadline(syntheticOrder, tones)
  if (headlineStatus === 'not_started' || headlineStatus === 'planned') {
    const latest = summary?.latest_trip_status
    if (latest === 'completed' || (summary?.completed_trips ?? 0) > 0) {
      if (
        sea &&
        (summary?.total_containers ?? 0) > 0 &&
        summary?.completed_containers === summary?.total_containers
      ) {
        headlineStatus = 'completed'
      } else if (!sea && (summary?.completed_trips ?? 0) === (summary?.total_trips ?? 0)) {
        headlineStatus = 'completed'
      } else if (latest) {
        headlineStatus = toneToFollowUpStatus(
          getContainerOperationalTone(latest, latest)
        )
      }
    }
  }

  const totalLabel = sea
    ? counts.total === 1
      ? t('1 حاوية')
      : `${counts.total.toLocaleString(getDateLocale())} حاويات`
    : counts.total === 1
      ? t('1 رحلة')
      : `${counts.total.toLocaleString(getDateLocale())} رحلات`

  return {
    headlineStatus,
    headlineLabel: t(FOLLOW_UP_TRANSPORT_STATUS_LABEL[headlineStatus]),
    transportTypeLabel: formatWorkQueueShipmentType(
      args.shipment.shipment_mode,
      args.shipment.cargo_form
    ),
    routeLabel: summary?.route?.trim() || '—',
    expectedDepartureAt: summary?.expected_departure_at ?? null,
    orderNumber: summary?.order?.order_number ?? null,
    orderStatusLabel: summary?.order
      ? summary.order.status_label ||
        (summary.order.status ? getTransportOrderStatusLabel(summary.order.status) : null)
      : null,
    unitNoun: totalLabel,
    counts,
    countsLine: formatCountsLine(counts, sea),
    lastUpdateAt: maxIso(
      summary?.latest_status_time,
      ...args.units.map((unit) => unit.lastUpdateAt)
    ),
    transportFinished: headlineStatus === 'completed',
  }
}

export function buildFollowUpSeaUnits(args: {
  orderId: number
  containers: TransportOrderContainer[]
  progress?: TransportContainerProgress
  trips: TransportTrip[]
  orderPods: TransportPod[]
}): FollowUpTransportUnitRow[] {
  const source = resolveFollowUpSeaContainerSource(args.orderId, args.containers, args.progress)
  const rows = buildContainerWorkspaceRows(source, args.progress, args.trips)
  const podsByTripId = new Map<number, TransportPod[]>()
  for (const trip of args.trips) {
    podsByTripId.set(
      trip.id,
      args.orderPods.filter((pod) => pod.transport_trip_id === trip.id)
    )
  }

  return rows.map((row) => {
    const listTrip = row.listTrip
    const progressTrip = row.trip
    const tripId = progressTrip?.trip_id ?? listTrip?.id ?? null
    const pod =
      findOrderWorkspacePod(args.orderPods, row.shipment_container_id) ??
      (tripId ? findWorkspacePod(podsByTripId, tripId, row.shipment_container_id) : null)
    const tripStatus = progressTrip?.trip_status ?? listTrip?.status ?? null
    const tone = getContainerOperationalTone(row.progressStatus, tripStatus)
    const podState = followUpPodState(pod, tripStatus, progressTrip?.pod_status)
    const lastUpdateAt = maxIso(
      progressTrip?.delivered_at,
      progressTrip?.actual_start_at,
      progressTrip?.port_exited_at,
      listTrip ? latestTripExecutionTimestamp(listTrip) : null,
      listTrip?.updated_at,
      pod?.finalized_at,
      pod?.updated_at
    )

    return {
      key: `container:${row.shipment_container_id}`,
      identity: row.container_number?.trim() || `#${row.shipment_container_id}`,
      identityKind: 'container' as const,
      driverName: followUpDriverName(progressTrip?.driver ?? listTrip?.driver),
      vehicleLabel: followUpVehicleLabel(progressTrip?.vehicle ?? listTrip?.vehicle),
      statusLabel: followUpUnitStatusLabel(row.progressStatus, tripStatus),
      tone,
      podLabel: followUpPodLabel(podState),
      hasSignedEvidence: hasSignedPod(pod),
      pod,
      tripId,
      orderId: args.orderId,
      shipmentContainerId: row.shipment_container_id,
      lastUpdateAt,
      actualStartAt: progressTrip?.actual_start_at ?? listTrip?.actual_start_at ?? null,
      inTransitAt: progressTrip?.port_exited_at ?? listTrip?.port_exited_at ?? null,
      deliveredAt: progressTrip?.delivered_at ?? listTrip?.delivered_at ?? null,
      completedAt: listTrip?.completed_at ?? null,
    }
  })
}

export function buildFollowUpTripUnits(args: {
  orderId: number | null
  trips: TransportTrip[]
  orderPods: TransportPod[]
}): FollowUpTransportUnitRow[] {
  const activeTrips = args.trips.filter((trip) => trip.status !== 'cancelled')
  const source = activeTrips.length > 0 ? activeTrips : args.trips

  return source.map((trip) => {
    const pod =
      args.orderPods.find((row) => row.transport_trip_id === trip.id && row.shipment_container_id == null) ??
      args.orderPods.find((row) => row.transport_trip_id === trip.id) ??
      null
    const tone = getContainerOperationalTone(trip.status, trip.status)
    const podState = followUpPodState(pod, trip.status, trip.pod_status)
    const lastUpdateAt = maxIso(
      latestTripExecutionTimestamp(trip),
      trip.updated_at,
      pod?.finalized_at,
      pod?.updated_at
    )

    return {
      key: `trip:${trip.id}`,
      identity: trip.trip_number,
      identityKind: 'trip' as const,
      driverName: followUpDriverName(trip.driver),
      vehicleLabel: followUpVehicleLabel(trip.vehicle),
      statusLabel: followUpUnitStatusLabel(trip.status, trip.status),
      tone,
      podLabel: followUpPodLabel(podState),
      hasSignedEvidence: hasSignedPod(pod),
      pod,
      tripId: trip.id,
      orderId: args.orderId,
      shipmentContainerId: null,
      lastUpdateAt,
      actualStartAt: trip.actual_start_at ?? null,
      inTransitAt: trip.port_exited_at ?? trip.arrived_at ?? null,
      deliveredAt: trip.delivered_at ?? null,
      completedAt: trip.completed_at ?? null,
    }
  })
}

export function buildFollowUpTransportSummary(args: {
  shipment: Shipment
  order: TransportOrder | null
  workItem?: TransportWorkQueueItem | null
  trips?: TransportTrip[]
  sea: boolean
  units: FollowUpTransportUnitRow[]
  progress?: TransportContainerProgress
}): FollowUpTransportSummaryView {
  const tones = args.units.map((unit) => unit.tone)
  const counts =
    args.sea && tones.length === 0
      ? countsFromProgressSummary(args.progress?.summary, 0)
      : countFromTones(tones)

  const headlineStatus = deriveHeadline(args.order, tones)
  const lastUpdateAt = maxIso(
    ...args.units.map((unit) => unit.lastUpdateAt),
    args.workItem?.expected_departure_updated_at,
    args.order?.updated_at
  )

  const totalLabel = args.sea
    ? counts.total === 1
      ? t('1 حاوية')
      : `${counts.total.toLocaleString(getDateLocale())} حاويات`
    : counts.total === 1
      ? t('1 رحلة')
      : `${counts.total.toLocaleString(getDateLocale())} رحلات`

  return {
    headlineStatus,
    headlineLabel: t(FOLLOW_UP_TRANSPORT_STATUS_LABEL[headlineStatus]),
    transportTypeLabel: formatWorkQueueShipmentType(
      args.shipment.shipment_mode,
      args.shipment.cargo_form
    ),
    routeLabel: orderRouteLabel(args.order),
    expectedDepartureAt: resolveExpectedDeparture(args.workItem, args.trips ?? []),
    orderNumber: args.order?.order_number ?? null,
    orderStatusLabel: args.order
      ? args.order.status_label || getTransportOrderStatusLabel(args.order.status)
      : null,
    unitNoun: totalLabel,
    counts,
    countsLine: formatCountsLine(counts, args.sea),
    lastUpdateAt,
    transportFinished: headlineStatus === 'completed',
  }
}

/** Expected departure may live on work-queue item or on trips when work-queue is inaccessible. */
export function resolveExpectedDeparture(
  workItem?: TransportWorkQueueItem | null,
  trips: TransportTrip[] = []
): string | null {
  if (workItem?.expected_departure_at) return workItem.expected_departure_at
  for (const trip of trips) {
    if (trip.expected_departure_at) return trip.expected_departure_at
  }
  return null
}
