import { CARGO_FORM_LABELS, SHIPMENT_MODE_LABELS } from '@/features/transport/utils/shipmentLabels'
import type { CargoForm, ShipmentMode } from '@/features/transport/types/shipment.type'
import type { TransportOrderContainer } from '../types/transportOrder.type'
import type { TransportPod } from '../types/transportPod.type'
import type { TransportTrip, TransportTripHistoryRow } from '../types/transportTrip.type'
import type {
  TransportContainerProgress,
  TransportContainerProgressSummary,
  TransportContainerProgressTrip,
} from '../types/transportTripContainer.type'
import {
  getContainerOperationalStatusLabel,
  getContainerOperationalTone,
  workspacePodState,
  type ContainerOperationalTone,
} from './containerWorkspace.helpers'
import { formatTransportCityName, formatPlanningLocationName } from './transportOrder.helpers'
import { isSeaContainerCargo, hasFinalizedDeliveryProof } from './transportTrip.helpers'
import { isPodFinalized } from './transportPod.helpers'
import { isYardDestination } from './transportMovement.helpers'
import {
  getTransportTripStatusLabel,
  toActiveTripFlowStatus,
} from '../constants/transportTrip.constants'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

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
  total: number
  completedCount: number
  deliveredCount: number
  activeCount: number
  pendingCount: number
  cancelledCount: number
}

export type HistoryModeTone = 'sea' | 'air' | 'land' | 'bulk' | 'neutral'

/** Sea child row: one Order Container, optionally enriched by container-progress. */
export interface HistorySeaRow {
  shipment_container_id: number
  transport_order_id: number
  container_number: string | null
  container_size: string | null
  container_type: string | null
  progressStatus: string
  trip: TransportContainerProgressTrip | null
  /** Route of this container: its trip's route, else its own planning points. */
  pickupLabel: string | null
  deliveryLabel: string | null
  toYard: boolean
  /** The container's other movements (e.g. the Port → Yard leg), oldest first. */
  otherMovements: TransportContainerProgressTrip[]
}

const PARENT_TONE_LABEL: Record<ContainerOperationalTone, string> = {
  completed: 'مكتملة',
  delivered: 'تم التسليم للعميل',
  at_yard: 'في الساحة',
  transit: 'في الطريق',
  heading: 'متجه للاستلام',
  planned: 'جاهزة للنقل',
  unplanned: 'بانتظار التجهيز',
  cancelled: 'ملغاة',
}

const PARENT_TONE_ORDER: ContainerOperationalTone[] = [
  'completed',
  'delivered',
  'at_yard',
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

function asHistoryRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function readHistoryString(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return null
}

/** Normalize mode/form tokens from trip list payloads (EN / AR / loose nesting). */
export function normalizeHistoryModeToken(value?: string | null): string | null {
  if (!value) return null
  const raw = value.trim().toLowerCase()
  if (!raw) return null
  if (raw === 'sea' || raw === t('بحري') || raw === 'marine') return 'sea'
  if (raw === 'air' || raw === t('جوي') || raw === 'aviation') return 'air'
  if (raw === 'land' || raw === t('بري') || raw === 'road') return 'land'
  return raw
}

export function normalizeHistoryCargoFormToken(value?: string | null): string | null {
  if (!value) return null
  const raw = value.trim().toLowerCase()
  if (!raw) return null
  if (raw === 'container' || raw === t('حاويات') || raw === 'containers') return 'container'
  if (raw === 'bulk' || raw === t('فرط') || raw === t('سائب')) return 'bulk'
  if (raw === 'general_cargo' || raw === t('بضاعة عامة') || raw === 'general') return 'general_cargo'
  if (raw === 'air_cargo' || raw === t('شحن جوي')) return 'air_cargo'
  if (raw === 'land_cargo' || raw === t('شحن بري')) return 'land_cargo'
  return raw
}

/** Presentation read of mode/form from whatever the trip list already returned. */
export function historyModeFormFromTrip(trip: TransportTrip): {
  mode: string | null
  form: string | null
  seaContainer: boolean
} {
  const order = trip.transport_order ?? null
  const shipment = order?.shipment ?? null
  const orderRec = asHistoryRecord(order)
  const shipmentRec = asHistoryRecord(shipment)

  const mode = normalizeHistoryModeToken(
    readHistoryString(
      shipment?.shipment_mode,
      shipmentRec?.shipment_mode,
      shipmentRec?.mode,
      orderRec?.shipment_mode
    )
  )
  const form = normalizeHistoryCargoFormToken(
    readHistoryString(
      shipment?.cargo_form,
      shipmentRec?.cargo_form,
      shipmentRec?.form,
      orderRec?.cargo_form
    )
  )
  const hasTripContainers =
    (trip.containers_count ?? 0) > 0 || (trip.containers?.length ?? 0) > 0
  const seaContainer =
    isSeaContainerCargo(
      mode || form
        ? {
            shipment_mode: (mode ?? undefined) as never,
            cargo_form: (form ?? undefined) as never,
          }
        : null,
      order
    ) ||
    (mode === 'sea' && form === 'container') ||
    (hasTripContainers && mode !== 'air' && mode !== 'land' && form !== 'bulk')

  return { mode, form, seaContainer }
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
    const modeForm = historyModeFormFromTrip(trip)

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
      if (!existing.shipmentMode && modeForm.mode) {
        existing.shipmentMode = modeForm.mode
      }
      if (!existing.cargoForm && modeForm.form) {
        existing.cargoForm = modeForm.form
      }
      if (!existing.seaContainer) {
        existing.seaContainer = modeForm.seaContainer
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
      shipmentMode: modeForm.mode,
      cargoForm: modeForm.form,
      seaContainer: modeForm.seaContainer,
      trips: [trip],
      pickupLabel: historyRouteParts(trip).pickup,
      deliveryLabel: historyRouteParts(trip).delivery,
    })
  }

  return Array.from(groups.values())
}

/**
 * One server history row (a transaction with all its trips) as the group the
 * history components render. Shipment facts come from the server row; route
 * labels still come from the trips.
 */
export function historyGroupFromRow(row: TransportTripHistoryRow): TripHistoryGroup {
  const fromTrips = groupTripsByTransaction(row.trips)[0]
  const orderIds = Array.from(new Set(row.trips.map((trip) => trip.transport_order_id)))

  return {
    key: `shipment:${row.shipment_id}`,
    shipmentId: row.shipment_id,
    orderIds,
    transactionNumber: row.transaction_number?.trim() || fromTrips?.transactionNumber || '—',
    clientName: row.client?.name?.trim() || fromTrips?.clientName || '—',
    blNumber: row.bl_number?.trim() || null,
    bayanNumber: row.bayan_number?.trim() || null,
    shipmentMode: normalizeHistoryModeToken(row.shipment_mode) ?? fromTrips?.shipmentMode ?? null,
    cargoForm: normalizeHistoryCargoFormToken(row.cargo_form) ?? fromTrips?.cargoForm ?? null,
    seaContainer: row.sea_container,
    trips: row.trips,
    pickupLabel: fromTrips?.pickupLabel ?? null,
    deliveryLabel: fromTrips?.deliveryLabel ?? null,
  }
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

export function historyModeLabel(
  mode?: string | null,
  cargoForm?: string | null,
  options?: { seaContainer?: boolean }
): string | null {
  const normalizedMode = normalizeHistoryModeToken(mode)
  const normalizedForm = normalizeHistoryCargoFormToken(cargoForm)

  if (normalizedMode === 'air' || normalizedForm === 'air_cargo') return t('جوي · بضائع عامة')
  if (normalizedMode === 'sea' && normalizedForm === 'container') return t('بحري · حاويات')
  if (normalizedMode === 'sea' && normalizedForm === 'bulk') return t('بحري · فرط')
  if (normalizedMode === 'land' || normalizedForm === 'land_cargo') return t('بري')
  if (normalizedForm === 'general_cargo') return t('بضائع عامة')
  if (normalizedForm === 'bulk') return t('بحري · فرط')
  if (options?.seaContainer || (normalizedForm === 'container' && normalizedMode === 'sea')) {
    return t('بحري · حاويات')
  }
  if (normalizedForm === 'container') return t('بحري · حاويات')

  const modeText = normalizedMode
    ? (t(SHIPMENT_MODE_LABELS[normalizedMode as ShipmentMode]) ?? null)
    : null
  const formText = normalizedForm
    ? (t(HISTORY_CARGO_FORM_LABELS[normalizedForm]) ??
      t(CARGO_FORM_LABELS[normalizedForm as CargoForm]) ??
      normalizedForm)
    : null
  if (modeText && formText && formText !== modeText) return `${modeText} · ${formText}`
  return modeText || formText || null
}

/** Presentation-only tone for compact mode badges. */
export function historyModeTone(
  mode?: string | null,
  cargoForm?: string | null,
  options?: { seaContainer?: boolean }
): HistoryModeTone {
  const normalizedMode = normalizeHistoryModeToken(mode)
  const normalizedForm = normalizeHistoryCargoFormToken(cargoForm)

  if (normalizedMode === 'air' || normalizedForm === 'air_cargo') return 'air'
  if (normalizedMode === 'sea' && normalizedForm === 'bulk') return 'bulk'
  if (normalizedForm === 'bulk') return 'bulk'
  if (normalizedMode === 'land' || normalizedForm === 'land_cargo') return 'land'
  if (
    options?.seaContainer ||
    (normalizedMode === 'sea' && normalizedForm === 'container') ||
    normalizedForm === 'container'
  ) {
    return 'sea'
  }
  if (normalizedMode === 'sea') return 'sea'
  return 'neutral'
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
    if (!Number.isNaN(numeric)) return `${numeric.toLocaleString(getDateLocale())} كجم`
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
    at_yard: 0,
    delivered: 0,
    completed: 0,
  }
  for (const row of rows) {
    const tone = getContainerOperationalTone(row.status, row.trip?.trip_status)
    if (tone === 'completed') counts.completed += 1
    else if (tone === 'delivered') counts.delivered += 1
    else if (tone === 'at_yard') counts.at_yard += 1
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
    at_yard_containers: counts.at_yard,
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
      pickupLabel: trip?.pickup_label?.trim() || containerPointLabel(container.pickup),
      deliveryLabel: trip?.delivery_label?.trim() || containerPointLabel(container.delivery),
      toYard: Boolean(trip?.destination_type && trip.destination_type !== 'customer'),
      otherMovements: (progressRow?.movements ?? []).filter(
        (movement) => movement.trip_id !== trip?.trip_id
      ),
    }
  })
}

function containerPointLabel(point?: TransportOrderContainer['pickup']): string | null {
  const city = formatTransportCityName(point?.city)
  const location = formatPlanningLocationName(point?.location)
  return [city, location].filter(Boolean).join(' — ') || null
}

function seaRouteKey(row: Pick<HistorySeaRow, 'pickupLabel' | 'deliveryLabel'>): string {
  return `${row.pickupLabel ?? ''}→${row.deliveryLabel ?? ''}`
}

/**
 * The route most containers of the transaction share (customer moves only).
 * Rows whose route differs from it are flagged in the history table.
 */
export function historyMainSeaRouteKey(rows: HistorySeaRow[]): string | null {
  const counts = new Map<string, number>()
  for (const row of rows) {
    if (row.toYard || (!row.pickupLabel && !row.deliveryLabel)) continue
    const key = seaRouteKey(row)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  let best: string | null = null
  let bestCount = 0
  for (const [key, count] of counts) {
    if (count > bestCount) {
      best = key
      bestCount = count
    }
  }
  return best
}

export function historySeaRouteDiffers(row: HistorySeaRow, mainKey: string | null): boolean {
  if (row.toYard || !mainKey) return false
  if (!row.pickupLabel && !row.deliveryLabel) return false
  return seaRouteKey(row) !== mainKey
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

  const completedCount = counts.get('completed') ?? 0
  const deliveredCount = counts.get('delivered') ?? 0
  const activeCount =
    (counts.get('transit') ?? 0) + (counts.get('heading') ?? 0) + (counts.get('at_yard') ?? 0)
  const pendingCount = (counts.get('planned') ?? 0) + (counts.get('unplanned') ?? 0)
  const cancelledCount = counts.get('cancelled') ?? 0

  return {
    unitLabel: formatArabicCount(rows.length, t('حاوية'), t('حاويتان'), t('حاويات')),
    parts: PARENT_TONE_ORDER.filter((tone) => (counts.get(tone) ?? 0) > 0).map((tone) => {
      const count = counts.get(tone) ?? 0
      if (tone === 'unplanned') return `${count} غير مخططة`
      return `${count} ${t(PARENT_TONE_LABEL[tone])}`
    }),
    total: rows.length,
    completedCount,
    deliveredCount,
    activeCount,
    pendingCount,
    cancelledCount,
  }
}

/**
 * Parent summary of a collapsed sea-container group, from the per-order
 * container summaries the trips list carries — containers, never trips.
 */
export function seaParentSummaryFromOrders(
  summaries: (TransportContainerProgressSummary | null | undefined)[]
): HistorySummary | null {
  const present = summaries.filter((summary): summary is TransportContainerProgressSummary => Boolean(summary))
  if (present.length === 0) return null

  const sum = (pick: (summary: TransportContainerProgressSummary) => number | undefined) =>
    present.reduce((total, summary) => total + (pick(summary) ?? 0), 0)

  const total = sum((s) => s.total_containers)
  if (total <= 0) return null

  const counts = new Map<ContainerOperationalTone, number>([
    ['completed', sum((s) => s.completed_containers)],
    ['delivered', sum((s) => s.delivered_containers)],
    ['at_yard', sum((s) => s.at_yard_containers)],
    ['transit', sum((s) => s.moving_containers)],
    ['planned', sum((s) => s.planned_containers) + sum((s) => s.assigned_containers)],
    ['unplanned', sum((s) => s.unplanned_containers)],
  ])

  return {
    unitLabel: formatArabicCount(total, t('حاوية'), t('حاويتان'), t('حاويات')),
    parts: PARENT_TONE_ORDER.filter((tone) => (counts.get(tone) ?? 0) > 0).map((tone) => {
      const count = counts.get(tone) ?? 0
      if (tone === 'unplanned') return `${count} غير مخططة`
      return `${count} ${t(PARENT_TONE_LABEL[tone])}`
    }),
    total,
    completedCount: counts.get('completed') ?? 0,
    deliveredCount: counts.get('delivered') ?? 0,
    activeCount: (counts.get('transit') ?? 0) + (counts.get('at_yard') ?? 0),
    pendingCount: (counts.get('planned') ?? 0) + (counts.get('unplanned') ?? 0),
    cancelledCount: 0,
  }
}

export function tripParentSummary(
  trips: TransportTrip[],
  options?: { cargoForm?: string | null; shipmentMode?: string | null }
): HistorySummary {
  const counts = new Map<string, number>()
  for (const trip of trips) {
    const label = historyTripStatusLabel(trip.status, trip.status_label)
    counts.set(label, (counts.get(label) ?? 0) + 1)
  }
  const parts: string[] = []
  const preferred = [
    t('مكتمل'),
    t('تم الوصول للعميل'),
    t('تم التسليم'),
    t('في الطريق'),
    t('متجه للاستلام'),
    t('مخطط'),
    t('ملغى'),
  ]
  for (const label of preferred) {
    const count = counts.get(label)
    if (count) parts.push(`${count} ${compactTripStatusLabel(label)}`)
  }
  for (const [label, count] of counts) {
    if (preferred.includes(label)) continue
    parts.push(`${count} ${compactTripStatusLabel(label)}`)
  }

  const completedCount = counts.get(t('مكتمل')) ?? counts.get(t('اكتمل النقل')) ?? 0
  const deliveredCount =
    (counts.get(t('تم الوصول للعميل')) ?? 0) + (counts.get(t('تم التسليم')) ?? 0)
  const activeCount =
    (counts.get(t('في الطريق')) ?? 0) +
    (counts.get(t('الشحنة في الطريق')) ?? 0) +
    (counts.get(t('متجه للاستلام')) ?? 0) +
    (counts.get(t('جاري التوجه للاستلام')) ?? 0)
  const pendingCount = (counts.get(t('مخطط')) ?? 0) + (counts.get(t('مخطط لها')) ?? 0)
  const cancelledCount = (counts.get(t('ملغى')) ?? 0) + (counts.get(t('ملغاة')) ?? 0)

  return {
    unitLabel: historyNonContainerUnitLabel(trips.length, options?.cargoForm, options?.shipmentMode),
    parts,
    total: trips.length,
    completedCount,
    deliveredCount,
    activeCount,
    pendingCount,
    cancelledCount,
  }
}

/** Human unit copy for air / land / general cargo parent rows. */
function historyNonContainerUnitLabel(
  count: number,
  cargoForm?: string | null,
  shipmentMode?: string | null
): string {
  const form = normalizeHistoryCargoFormToken(cargoForm)
  const mode = normalizeHistoryModeToken(shipmentMode)
  if (mode === 'air' || form === 'air_cargo' || form === 'general_cargo') {
    return count <= 1 ? t('بضائع عامة') : formatArabicCount(count, t('وحدة'), t('وحدتان'), t('وحدات'))
  }
  return formatArabicCount(count, t('وحدة'), t('وحدتان'), t('وحدات'))
}

/** Compact progress line for parent registry columns. */
export function historyProgressText(summary: HistorySummary): string {
  if (summary.total <= 0) return '—'
  if (summary.completedCount === summary.total) {
    return `${summary.completedCount} / ${summary.total} مكتملة`
  }
  if (summary.parts.length > 0) return summary.parts.join(' · ')
  return `${summary.completedCount} / ${summary.total}`
}

/** One concise high-level status derived from existing summary counts. */
export function historyParentStatusText(summary: HistorySummary): string {
  const {
    total,
    completedCount,
    deliveredCount,
    activeCount,
    pendingCount,
    cancelledCount,
  } = summary
  if (total <= 0) return '—'
  if (cancelledCount === total) return t('ملغاة')
  if (completedCount === total) return t('مكتملة')
  if (completedCount + deliveredCount === total && deliveredCount > 0) return t('تم التسليم')
  if (activeCount > 0 && completedCount === 0 && deliveredCount === 0 && pendingCount === 0) {
    return t('في الطريق')
  }
  if (activeCount > 0 || deliveredCount > 0 || completedCount > 0) return t('قيد التشغيل')
  if (pendingCount === total || pendingCount > 0) return t('مضافة')
  return t('مضافة')
}

export function historyTripStatusLabel(
  status: string,
  statusLabel?: string | null
): string {
  const active = toActiveTripFlowStatus(status)
  if (active) return getTransportTripStatusLabel(active)
  if (status === 'cancelled') return t('ملغاة')
  return statusLabel?.trim() || getTransportTripStatusLabel(status)
}

export function historyContainerStatusLabel(
  progressStatus: string,
  tripStatus?: string | null
): string {
  return getContainerOperationalStatusLabel(progressStatus, tripStatus)
}

export function historyPodLabel(pod: TransportPod | null | undefined, hasTrip = true): string {
  if (!hasTrip) return t('لا يوجد')
  if (!pod) return t('لا يوجد')
  if (isPodFinalized(pod)) return t('معتمد')
  const state = workspacePodState(pod)
  if (state === 'awaiting_proof') return t('بانتظار الإثبات')
  if (state === 'ready_to_print' || state === 'draft') return t('مسودة')
  return t('لا يوجد')
}

export function historyPodVariant(
  label: string
): 'success' | 'warning' | 'neutral' {
  if (label === t('معتمد')) return 'success'
  if (label === t('مسودة') || label === t('بانتظار الإثبات')) return 'warning'
  return 'neutral'
}

/** Completed trip/container without finalized POD — show beside the container. */
export function historyNeedsDeliveryProofWarning(
  tripStatus: string | null | undefined,
  progressStatus: string | null | undefined,
  pod: TransportPod | null | undefined
): boolean {
  const completed =
    tripStatus === 'completed' ||
    progressStatus === 'completed'
  if (!completed) return false
  return !pod || !isPodFinalized(pod)
}

/** List-level: completed trip still missing finalized POD (uses trip.pod_status). */
/**
 * A completed customer delivery still needs attention until its POD is
 * finalized AND the receiver-signed copy is uploaded.
 */
export function tripNeedsDeliveryProofAttention(
  trip: Pick<TransportTrip, 'status' | 'pod_required' | 'pod_status' | 'pod_signed' | 'destination_type'>
): boolean {
  if (trip.status !== 'completed') return false
  if (isYardDestination(trip)) return false
  if (trip.pod_required === false) return false
  return !hasFinalizedDeliveryProof(trip) || trip.pod_signed === false
}

export function groupNeedsDeliveryProofAttention(group: TripHistoryGroup): boolean {
  return group.trips.some(tripNeedsDeliveryProofAttention)
}

/** The whole transport order is closed (every container/cargo moved). */
function tripOrderCompleted(trip: Pick<TransportTrip, 'transport_order'>): boolean {
  return trip.transport_order?.status === 'completed'
}

/**
 * A completed trip keeps its shipment on the active tab while the shipment is
 * not 100% done: another container is still pending, or its POD is missing.
 */
export function tripKeepsShipmentActive(
  trip: Pick<
    TransportTrip,
    'status' | 'pod_required' | 'pod_status' | 'pod_signed' | 'destination_type' | 'transport_order'
  >
): boolean {
  if (trip.status !== 'completed') return false
  return !tripOrderCompleted(trip) || tripNeedsDeliveryProofAttention(trip)
}

/**
 * Completed tab — the shipment is 100% done: its transport order is completed
 * (all containers moved), every trip is completed, and every customer
 * delivery has a finalized POD with the signed copy uploaded.
 */
export function isHistoryGroupDeliverySettled(group: TripHistoryGroup): boolean {
  if (group.trips.length === 0) return false
  if (!group.trips.every((trip) => trip.status === 'completed')) return false
  if (!group.trips.every(tripOrderCompleted)) return false
  return !groupNeedsDeliveryProofAttention(group)
}

function compactTripStatusLabel(label: string): string {
  switch (label) {
    case t('مكتمل'):
    case t('اكتمل النقل'):
      return t('مكتملة')
    case t('في الطريق'):
    case t('الشحنة في الطريق'):
      return t('في الطريق')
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
  if (count === 1) return t('معاملة واحدة')
  if (count === 2) return t('معاملتان')
  return `${count} معاملات`
}
