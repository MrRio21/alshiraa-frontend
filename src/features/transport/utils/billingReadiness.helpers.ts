import type { TransportContainerProgressSummary } from '../types/transportTripContainer.type'

export interface BillingTripPodRef {
  trip_id: number
  trip_number?: string | null
  shipment_container_id?: number | null
  container_number?: string | null
  pod_status?: string | null
}

export interface ParsedBillingReadinessDetails {
  orderStatus: string | null
  customerPrice: string | number | null
  currencyCode: string | null
  tripCount: number | null
  openTripCount: number | null
  completedTripCount: number | null
  cancelledTripCount: number | null
  pendingExpenseCount: number | null
  tripsMissingPodCount: number | null
  tripsMissingPod: BillingTripPodRef[]
  tripsWithDraftPod: BillingTripPodRef[]
  containerProgress: TransportContainerProgressSummary | null
}

function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function asString(value: unknown): string | null {
  if (typeof value === 'string' && value.trim() !== '') return value
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return null
}

function asTripPodRef(value: unknown): BillingTripPodRef | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Record<string, unknown>
  const tripId = asNumber(row.trip_id)
  if (tripId == null) return null
  return {
    trip_id: tripId,
    trip_number: asString(row.trip_number),
    shipment_container_id: asNumber(row.shipment_container_id),
    container_number: asString(row.container_number),
    pod_status: asString(row.pod_status),
  }
}

function asTripPodRefs(value: unknown): BillingTripPodRef[] {
  if (!Array.isArray(value)) return []
  return value.map(asTripPodRef).filter((row): row is BillingTripPodRef => row !== null)
}

function asContainerProgress(value: unknown): TransportContainerProgressSummary | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const row = value as Record<string, unknown>
  const total = asNumber(row.total_containers)
  const completed = asNumber(row.completed_containers)
  if (total == null && completed == null) return null
  return {
    total_containers: total ?? 0,
    unplanned_containers: asNumber(row.unplanned_containers) ?? 0,
    planned_containers: asNumber(row.planned_containers) ?? 0,
    assigned_containers: asNumber(row.assigned_containers) ?? 0,
    moving_containers: asNumber(row.moving_containers) ?? 0,
    at_yard_containers: asNumber(row.at_yard_containers) ?? 0,
    delivered_containers: asNumber(row.delivered_containers) ?? 0,
    completed_containers: completed ?? 0,
    progress_percentage: asNumber(row.progress_percentage) ?? 0,
  }
}

export function parseBillingReadinessDetails(
  details: Record<string, unknown> | null | undefined
): ParsedBillingReadinessDetails {
  const source = details ?? {}

  return {
    orderStatus: asString(source.order_status),
    customerPrice:
      source.client_price_total == null
        ? null
        : (asString(source.client_price_total) ?? asNumber(source.client_price_total)),
    currencyCode: asString(source.currency_code),
    tripCount: asNumber(source.trip_count),
    openTripCount: asNumber(source.open_trip_count),
    completedTripCount: asNumber(source.completed_trip_count),
    cancelledTripCount: asNumber(source.cancelled_trip_count),
    pendingExpenseCount: asNumber(source.pending_expense_count),
    tripsMissingPodCount: asNumber(source.trips_missing_pod),
    tripsMissingPod: asTripPodRefs(source.trips_missing_pod_ids),
    tripsWithDraftPod: asTripPodRefs(source.trips_with_draft_pod),
    containerProgress: asContainerProgress(source.container_progress),
  }
}

export function billingPodRefsUseContainers(refs: BillingTripPodRef[]): boolean {
  return refs.some((ref) => Boolean(ref.container_number || ref.shipment_container_id))
}

export function formatTripPodRefs(refs: BillingTripPodRef[]): string {
  const labels = refs
    .map((ref) => {
      if (ref.container_number?.trim()) return ref.container_number.trim()
      if (ref.shipment_container_id) return `#${ref.shipment_container_id}`
      return ref.trip_number?.trim() || `#${ref.trip_id}`
    })
    .filter(Boolean)
  return labels.join('، ')
}
