import { CARGO_FORM_LABELS, SHIPMENT_MODE_LABELS } from '@/features/shipments/utils/shipmentLabels'
import type { CargoForm, ShipmentMode } from '@/features/shipments/types/shipment.type'
import type { TransportOrderContainer } from '../types/transportOrder.type'
import type { TransportPod } from '../types/transportPod.type'
import type { TransportTrip } from '../types/transportTrip.type'
import type {
  TransportContainerProgress,
  TransportContainerProgressSummary,
  TransportContainerProgressTrip,
} from '../types/transportTripContainer.type'
import {
  getContainerOperationalStatusLabel,
  getContainerOperationalTone,
  workspacePodState,
  workspacePodStateLabel,
  type ContainerOperationalTone,
} from './containerWorkspace.helpers'
import { formatTransportCityName, formatPlanningLocationName } from './transportOrder.helpers'
import { isSeaContainerCargo } from './transportTrip.helpers'
import {
  getTransportTripStatusLabel,
  toActiveTripFlowStatus,
} from '../constants/transportTrip.constants'

export interface TripHistoryGroup {
  key: string
  shipmentId: number | null
  orderIds: number[]
  transactionNumber: string
  clientName: string
  blNumber: string | null
  bayanNumber: string | null
  shipmentMode: string | null
  cargoForm: string | null
  seaContainer: boolean
  trips: TransportTrip[]
  pickupLabel: string | null
  deliveryLabel: string | null
}

export interface HistorySummary {
  unitLabel: string
  parts: string[]
}

/** Sea child row: one Order Container, optionally enriched by container-progress. */
export interface HistorySeaRow {
  shipment_container_id: number
  transport_order_id: number
  container_number: string | null
  container_size: string | null
  container_type: string | null
  progressStatus: string
  trip: TransportContainerProgressTrip | null
}

const PARENT_TONE_LABEL: Record<ContainerOperationalTone, string> = {
  completed: 'مكتملة',
  delivered: 'تم التسليم',
  transit: 'في الطريق',
  heading: 'جاري التوجه للاستلام',
  planned: 'مخطط لها',
  unplanned: 'لم يتم التخطيط',
  cancelled: 'ملغاة',
}

const PARENT_TONE_ORDER: ContainerOperationalTone[] = [
  'completed',
  'delivered',
  'transit',
  'heading',
  'planned',
  'unplanned',
  'cancelled',
]

const HISTORY_CARGO_FORM_LABELS: Record<string, string> = {
  container: 'حاويات',
  bulk: 'فرط',
  general_cargo: 'بضاعة عامة',
  air_cargo: 'جوي',
  land_cargo: 'بري',
}

export function groupTripsByTransaction(trips: TransportTrip[]): TripHistoryGroup[] {
  const groups = new Map<string, TripHistoryGroup>()

  for (const trip of trips) {
    const shipment = trip.transport_order?.shipment ?? null
    const shipmentId = shipment?.id && shipment.id > 0 ? shipment.id : null
    const transaction =
      shipment?.transaction_number?.trim() || shipment?.shipment_number?.trim() || ''
    const key = shipmentId
      ? `shipment:${shipmentId}`
      : transaction
        ? `txn:${transaction}`
        : `order:${trip.transport_order_id}`

    const existing = groups.get(key)
    if (existing) {
      existing.trips.push(trip)
      if (!existing.orderIds.includes(trip.transport_order_id)) {
        existing.orderIds.push(trip.transport_order_id)
      }
      if (existing.transactionNumber === '—' && transaction) {
        existing.transactionNumber = transaction
      }
      if (existing.clientName === '—') {
        existing.clientName = historyClientName(trip)
      }
      if (!existing.blNumber && shipment?.bl_number?.trim()) {
        existing.blNumber = shipment.bl_number.trim()
      }
      if (!existing.bayanNumber && shipment?.bayan_number?.trim()) {
        existing.bayanNumber = shipment.bayan_number.trim()
      }
      if (!existing.pickupLabel || !existing.deliveryLabel) {
        const route = historyRouteParts(trip)
        existing.pickupLabel = existing.pickupLabel || route.pickup
        existing.deliveryLabel = existing.deliveryLabel || route.delivery
      }
      if (!existing.shipmentMode && shipment?.shipment_mode) {
        existing.shipmentMode = shipment.shipment_mode
      }
      if (!existing.cargoForm && shipment?.cargo_form) {
        existing.cargoForm = shipment.cargo_form
      }
      if (!existing.seaContainer) {
        existing.seaContainer = isSeaContainerCargo(null, null, shipment)
      }
      continue
    }

    groups.set(key, {
      key,
      shipmentId,
      orderIds: [trip.transport_order_id],
      transactionNumber: transaction || '—',
      clientName: historyClientName(trip),
      blNumber: shipment?.bl_number?.trim() || null,
      bayanNumber: shipment?.bayan_number?.trim() || null,
      shipmentMode: shipment?.shipment_mode ?? null,
      cargoForm: shipment?.cargo_form ?? null,
      seaContainer: isSeaContainerCargo(null, null, shipment),
      trips: [trip],
      pickupLabel: historyRouteParts(trip).pickup,
      deliveryLabel: historyRouteParts(trip).delivery,
    })
  }

  return Array.from(groups.values())
}

export function historyClientName(trip: TransportTrip): string {
  return (
    trip.transport_order?.client?.name_ar?.trim() ||
    trip.transport_order?.client?.name?.trim() ||
    '—'
  )
}

function historyCityName(point?: TransportTrip['pickup']): string | null {
  return (
    formatTransportCityName(point?.city) ||
    formatPlanningLocationName(point?.location) ||
    null
  )
}

export function historyRouteParts(trip: TransportTrip): {
  pickup: string | null
  delivery: string | null
} {
  return {
    pickup: historyCityName(trip.pickup),
    delivery: historyCityName(trip.delivery),
  }
}

export function historyRouteLabel(trip: TransportTrip): string | null {
  const { pickup, delivery } = historyRouteParts(trip)
  if (!pickup && !delivery) return null
  if (!pickup) return delivery
  if (!delivery) return pickup
  return `${pickup} → ${delivery}`
}

export function historyModeLabel(mode?: string | null, cargoForm?: string | null): string | null {
  if (mode === 'air' || cargoForm === 'air_cargo') return 'جوي'
  if (mode === 'sea' && cargoForm === 'container') return 'بحري · حاويات'
  if (mode === 'sea' && cargoForm === 'bulk') return 'بحري · فرط'
  if (cargoForm === 'general_cargo') return 'بضاعة عامة'
  if (cargoForm === 'bulk') return 'بحري · فرط'
  if (cargoForm === 'container' && mode === 'sea') return 'بحري · حاويات'

  const modeText = mode ? (SHIPMENT_MODE_LABELS[mode as ShipmentMode] ?? null) : null
  const formText = cargoForm
    ? (HISTORY_CARGO_FORM_LABELS[cargoForm] ?? CARGO_FORM_LABELS[cargoForm as CargoForm] ?? cargoForm)
    : null
  if (modeText && formText && formText !== modeText) return `${modeText} · ${formText}`
  return modeText || formText || null
}

export function historyDriverName(trip?: TransportTrip | null, fallbackName?: string | null): string {
  return (
    trip?.driver?.name_ar?.trim() ||
    trip?.driver?.name?.trim() ||
    fallbackName?.trim() ||
    '—'
  )
}

export function historyVehicleLine(
  trip?: TransportTrip | null,
  fallback?: { vehicle_code?: string | null; plate_number?: string | null } | null
): string {
  const code = trip?.vehicle?.vehicle_code?.trim() || fallback?.vehicle_code?.trim() || ''
  const plate = trip?.vehicle?.plate_number?.trim() || fallback?.plate_number?.trim() || ''
  if (code && plate && code !== plate) return `${code} · ${plate}`
  return code || plate || '—'
}

export function historyCargoSummary(trip: TransportTrip): string | null {
  const weight = trip.transport_order?.weight_kg
  if (weight != null && String(weight).trim() !== '') {
    const numeric = typeof weight === 'string' ? Number(weight) : weight
    if (!Number.isNaN(numeric)) return `${numeric.toLocaleString('ar-SA')} كجم`
    return `${weight} كجم`
  }
  const quantity = trip.transport_order?.quantity
  if (quantity != null && String(quantity).trim() !== '') return String(quantity)
  return null
}

export function uniqueTripsById(trips: TransportTrip[]): TransportTrip[] {
  const seen = new Set<number>()
  const result: TransportTrip[] = []
  for (const trip of trips) {
    if (seen.has(trip.id)) continue
    seen.add(trip.id)
    result.push(trip)
  }
  return result
}

export function mergeContainerProgress(
  records: Array<TransportContainerProgress | undefined>
): TransportContainerProgress | undefined {
  const applicable = records.filter((record): record is TransportContainerProgress => Boolean(record))
  if (applicable.length === 0) return undefined
  if (applicable.length === 1) return applicable[0]

  const containers = new Map(
    applicable.flatMap((record) =>
      (record.containers ?? []).map((row) => [row.shipment_container_id, row] as const)
    )
  )
  const rows = Array.from(containers.values())
  return {
    applicable: applicable.some((record) => record.applicable),
    containers: rows,
    summary: summarizeProgressRows(rows, applicable[0]?.summary),
  }
}

function summarizeProgressRows(
  rows: TransportContainerProgress['containers'],
  fallback?: TransportContainerProgressSummary
): TransportContainerProgressSummary {
  const counts: Record<string, number> = {
    unplanned: 0,
    planned: 0,
    assigned: 0,
    moving: 0,
    delivered: 0,
    completed: 0,
  }
  for (const row of rows) {
    const tone = getContainerOperationalTone(row.status, row.trip?.trip_status)
    if (tone === 'completed') counts.completed += 1
    else if (tone === 'delivered') counts.delivered += 1
    else if (tone === 'transit' || tone === 'heading') counts.moving += 1
    else if (tone === 'planned') counts.planned += 1
    else if (tone === 'cancelled') counts.planned += 1
    else counts.unplanned += 1
  }
  const total = rows.length || fallback?.total_containers || 0
  const completed = counts.completed
  return {
    total_containers: total,
    unplanned_containers: counts.unplanned,
    planned_containers: counts.planned,
    assigned_containers: counts.assigned,
    moving_containers: counts.moving,
    delivered_containers: counts.delivered,
    completed_containers: completed,
    progress_percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
  }
}

export function uniqueOrderContainers(
  containers: TransportOrderContainer[]
): TransportOrderContainer[] {
  const seen = new Set<number>()
  const result: TransportOrderContainer[] = []
  for (const container of containers) {
    const id = container.shipment_container_id
    if (!id || seen.has(id)) continue
    seen.add(id)
    result.push(container)
  }
  return result
}

/**
 * Sea children are Order Containers. Progress.trip is optional related data only.
 * Unplanned containers with no trip still produce a row.
 */
export function buildHistorySeaRows(
  orderContainers: TransportOrderContainer[],
  progress?: TransportContainerProgress
): HistorySeaRow[] {
  const progressById = new Map(
    (progress?.containers ?? []).map((row) => [row.shipment_container_id, row] as const)
  )

  return uniqueOrderContainers(orderContainers).map((container) => {
    const progressRow = progressById.get(container.shipment_container_id) ?? null
    const trip = progressRow?.trip ?? null
    return {
      shipment_container_id: container.shipment_container_id,
      transport_order_id: container.transport_order_id,
      container_number:
        container.container_number?.trim() ||
        container.shipment_container?.container_number?.trim() ||
        progressRow?.container_number?.trim() ||
        null,
      container_size: progressRow?.container_size ?? null,
      container_type: progressRow?.container_type ?? null,
      progressStatus: trip ? progressRow?.status || 'planned' : 'unplanned',
      trip,
    }
  })
}

export function seaParentSummary(rows: HistorySeaRow[]): HistorySummary | null {
  if (rows.length === 0) return null

  const counts = new Map<ContainerOperationalTone, number>()
  for (const row of rows) {
    const tone = row.trip
      ? getContainerOperationalTone(row.progressStatus, row.trip.trip_status)
      : 'unplanned'
    counts.set(tone, (counts.get(tone) ?? 0) + 1)
  }

  return {
    unitLabel: formatArabicCount(rows.length, 'حاوية', 'حاويتان', 'حاويات'),
    parts: PARENT_TONE_ORDER.filter((tone) => (counts.get(tone) ?? 0) > 0).map(
      (tone) => `${counts.get(tone)} ${PARENT_TONE_LABEL[tone]}`
    ),
  }
}

export function tripParentSummary(trips: TransportTrip[]): HistorySummary {
  const counts = new Map<string, number>()
  for (const trip of trips) {
    const label = historyTripStatusLabel(trip.status, trip.status_label)
    counts.set(label, (counts.get(label) ?? 0) + 1)
  }
  const parts: string[] = []
  const preferred = [
    'اكتمل النقل',
    'تم التسليم',
    'الشحنة في الطريق',
    'جاري التوجه للاستلام',
    'مخطط لها',
    'ملغاة',
  ]
  for (const label of preferred) {
    const count = counts.get(label)
    if (count) parts.push(`${count} ${compactTripStatusLabel(label)}`)
  }
  for (const [label, count] of counts) {
    if (preferred.includes(label)) continue
    parts.push(`${count} ${compactTripStatusLabel(label)}`)
  }
  return {
    unitLabel: formatArabicCount(trips.length, 'رحلة', 'رحلتان', 'رحلات'),
    parts,
  }
}

export function historyTripStatusLabel(
  status: string,
  statusLabel?: string | null
): string {
  const active = toActiveTripFlowStatus(status)
  if (active) return getTransportTripStatusLabel(active)
  if (status === 'cancelled') return 'ملغاة'
  return statusLabel?.trim() || getTransportTripStatusLabel(status)
}

export function historyContainerStatusLabel(
  progressStatus: string,
  tripStatus?: string | null
): string {
  return getContainerOperationalStatusLabel(progressStatus, tripStatus)
}

export function historyPodLabel(pod: TransportPod | null | undefined, hasTrip = true): string {
  if (!hasTrip) return 'لا يوجد POD'
  if (pod) return workspacePodStateLabel(workspacePodState(pod))
  return 'لا يوجد POD'
}

function compactTripStatusLabel(label: string): string {
  switch (label) {
    case 'اكتمل النقل':
      return 'مكتملة'
    case 'الشحنة في الطريق':
      return 'في الطريق'
    default:
      return label
  }
}

function formatArabicCount(
  count: number,
  singular: string,
  dual: string,
  plural: string
): string {
  if (count === 1) return `${singular} واحدة`
  if (count === 2) return dual
  return `${count} ${plural}`
}

export function formatHistoryGroupsCount(count: number): string {
  if (count === 1) return 'معاملة واحدة'
  if (count === 2) return 'معاملتان'
  return `${count} معاملات`
}
