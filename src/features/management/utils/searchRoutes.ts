import type { SearchEntityType, SearchHit, SearchResponse } from '../types/management.type'
import {
  SEARCH_GROUP_ORDER,
  getStageLabel,
  isKnownSearchEntity,
  type SearchGroupKey,
} from './managementLabels'

const SEARCH_ROUTES: Record<SearchEntityType, (id: number) => string> = {
  shipment: (id) => `/shipments/${id}`,
  client: (id) => `/clients/${id}`,
  transport_order: (id) => `/transport/orders/${id}`,
  trip: (id) => `/transport/trips/${id}`,
  driver: (id) => `/transport/drivers/${id}`,
  vehicle: (id) => `/transport/vehicles/${id}`,
  invoice: (id) => `/finance/invoices/${id}`,
}

export function getSearchResultPath(hit: Pick<SearchHit, 'entity_type' | 'id'>): string | null {
  if (!isKnownSearchEntity(hit.entity_type)) return null
  return SEARCH_ROUTES[hit.entity_type](hit.id)
}

export function formatSearchContext(hit: SearchHit): string {
  const context = hit.context ?? {}
  const entityType = isKnownSearchEntity(hit.entity_type) ? hit.entity_type : null
  const parts: string[] = []

  if (entityType === 'shipment') {
    const clientName = typeof context.client_name === 'string' ? context.client_name : null
    const stage = typeof context.current_stage === 'string' ? context.current_stage : null
    const bayan = typeof context.bayan_number === 'string' ? context.bayan_number : null
    if (clientName) parts.push(clientName)
    if (stage) parts.push(getStageLabel(stage))
    if (bayan) parts.push(`بيان ${bayan}`)
  } else if (entityType === 'transport_order') {
    const reference =
      typeof context.shipment_reference === 'string' ? context.shipment_reference : null
    if (reference) parts.push(reference)
  } else if (entityType === 'trip') {
    const orderNumber = typeof context.order_number === 'string' ? context.order_number : null
    if (orderNumber) parts.push(orderNumber)
  } else if (entityType === 'driver') {
    const phone = typeof context.phone === 'string' ? context.phone : null
    if (phone) parts.push(phone)
  } else if (entityType === 'vehicle') {
    const plateKey = typeof context.plate_key === 'string' ? context.plate_key : null
    if (plateKey) parts.push(plateKey)
  }

  return parts.filter(Boolean).join(' · ')
}

export function flattenSearchResults(
  data: SearchResponse | undefined
): { group: SearchGroupKey; hit: SearchHit }[] {
  if (!data) return []
  return SEARCH_GROUP_ORDER.flatMap((group) =>
    (data[group] ?? []).map((hit) => ({ group, hit }))
  )
}
