import type {
  ContainerExtensionContainer,
  ContainerExtensionRequest,
  ContainerExtensionShipmentDetails,
  ContainerExtensionWorkspaceCounts,
  ContainerExtensionWorkspaceParams,
  ContainerExtensionWorkspaceResponse,
  ContainerExtensionWorkspaceShipment,
} from '../types/containerExtension.type'

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function asNumber(value: unknown, fallback = 0): number {
  const numeric = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(numeric) ? numeric : fallback
}

function asNullableNumber(value: unknown): number | null {
  if (value == null || value === '') return null
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric : null
}

/** Laravel JsonResource collections sometimes wrap rows as `{ data: T[] }`. */
export function asResourceList<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[]
  if (isRecord(value) && Array.isArray(value.data)) return value.data as T[]
  return []
}

function unwrapDataLayers(raw: unknown): unknown {
  let current = raw
  for (let i = 0; i < 3; i += 1) {
    if (!isRecord(current) || !('data' in current) || current.data == null) return current
    if ('urgent' in current || 'shipment' in current || 'shipments' in current) return current
    if (
      isRecord(current.data) &&
      ('urgent' in current.data ||
        'shipment' in current.data ||
        'shipments' in current.data ||
        'items' in current.data)
    ) {
      current = current.data
      continue
    }
    return current
  }
  return current
}

function normalizeWorkspaceShipment(value: unknown): ContainerExtensionWorkspaceShipment {
  const source = isRecord(value) ? { ...value } : {}
  const shipment = source as ContainerExtensionWorkspaceShipment
  if ('containers' in source) {
    shipment.containers = asResourceList<ContainerExtensionContainer>(source.containers)
  }
  return shipment
}

function readCounts(value: unknown): ContainerExtensionWorkspaceCounts {
  const source = isRecord(value) ? value : {}
  return {
    shipments: asNumber(source.shipments),
    overdue_containers: asNumber(source.overdue_containers),
    due_within_3_days_containers: asNumber(source.due_within_3_days_containers),
    new_requests: asNumber(source.new_requests),
    requested_awaiting_confirmation: asNumber(source.requested_awaiting_confirmation),
    pending_extension_payments: asNumber(source.pending_extension_payments),
  }
}

export function workspaceQueryParams(
  params?: ContainerExtensionWorkspaceParams
): Record<string, string | number> {
  const query: Record<string, string | number> = {}
  if (params?.page != null) query.page = params.page
  if (params?.per_page != null) query.per_page = params.per_page

  const search = params?.search?.trim()
  if (search) query.search = search

  const transactionNumber = params?.transaction_number?.trim()
  if (transactionNumber) query.transaction_number = transactionNumber

  const blNumber = params?.bl_number?.trim()
  if (blNumber) query.bl_number = blNumber

  const containerNumber = params?.container_number?.trim()
  if (containerNumber) query.container_number = containerNumber

  if (
    params?.urgent_only === true ||
    params?.urgent_only === 1 ||
    params?.urgent_only === '1'
  ) {
    query.urgent_only = 1
  }

  const status = params?.extension_request_status?.trim()
  if (status) query.extension_request_status = status

  return query
}

export function normalizeWorkspaceResponse(raw: unknown): ContainerExtensionWorkspaceResponse {
  const payload = unwrapDataLayers(raw)
  const record = isRecord(payload) ? payload : {}
  const urgent = isRecord(record.urgent) ? record.urgent : {}
  const shipmentsBlock = isRecord(record.shipments) ? record.shipments : record
  const pagination = isRecord(shipmentsBlock.pagination)
    ? shipmentsBlock.pagination
    : isRecord(shipmentsBlock.meta)
      ? shipmentsBlock.meta
      : {}

  return {
    urgent: {
      counts: readCounts(urgent.counts),
      shipments: asResourceList<unknown>(urgent.shipments).map(normalizeWorkspaceShipment),
    },
    shipments: {
      items: asResourceList<unknown>(shipmentsBlock.items ?? shipmentsBlock.data).map(
        normalizeWorkspaceShipment
      ),
      pagination: {
        total: asNumber(pagination.total),
        per_page: asNumber(pagination.per_page, 20),
        current_page: asNumber(pagination.current_page, 1),
        last_page: asNumber(pagination.last_page, 1),
        from: asNullableNumber(pagination.from),
        to: asNullableNumber(pagination.to),
      },
    },
  }
}

export function normalizeShipmentDetails(raw: unknown): ContainerExtensionShipmentDetails {
  const payload = unwrapDataLayers(raw)
  const record = isRecord(payload) ? payload : {}
  const shipment = isRecord(record.shipment)
    ? record.shipment
    : 'id' in record
      ? record
      : {}

  return {
    shipment: shipment as ContainerExtensionShipmentDetails['shipment'],
    containers: asResourceList(record.containers),
    extension_requests: asResourceList<ContainerExtensionRequest>(record.extension_requests),
  }
}
