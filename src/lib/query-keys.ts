import { createQueryKeys } from './genericCrudService'

/**
 * Centralised React Query key registry.
 *
 * All keys are created via `createQueryKeys` which produces a stable,
 * hierarchical structure: all → lists() → list(params) → detail(id).
 *
 * Auth keys are defined inline (they don't follow CRUD pagination).
 */

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authKeys = {
  all: ['auth'] as const,
  me: ['auth', 'me'] as const,
}

// ── Master Data ───────────────────────────────────────────────────────────────
export const agentKeys = createQueryKeys('agents')
export const brokerKeys = createQueryKeys('brokers')
export const clientKeys = createQueryKeys('clients')
export const clientAttachmentKeys = {
  all: (clientId: number) => ['clients', clientId, 'attachments'] as const,
  lists: (clientId: number) => [...clientAttachmentKeys.all(clientId), 'list'] as const,
  list: (clientId: number, params?: unknown) =>
    [...clientAttachmentKeys.lists(clientId), params] as const,
}
export const clientBranchKeys = createQueryKeys('client-branches')
export const countryKeys = createQueryKeys('countries')
export const cityKeys = createQueryKeys('cities')
export const departmentKeys = createQueryKeys('departments')
export const supplierKeys = createQueryKeys('suppliers')
export const freightForwarderKeys = createQueryKeys('freight-forwarders')
export const portKeys = createQueryKeys('ports')
export const terminalKeys = createQueryKeys('terminals')
export const shippingLineKeys = createQueryKeys('shipping-lines')
export const documentTypeKeys = createQueryKeys('document-types')
export const serviceKeys = createQueryKeys('services')
export const shipmentUpdateStatusKeys = createQueryKeys('shipment-update-statuses')
/** @deprecated legacy lookup — not in Postman V5; kept for out-of-scope consumers */
export const shipmentStatusKeys = createQueryKeys('shipment-statuses')
export const clearanceStatusKeys = createQueryKeys('clearance-statuses')
export const vesselStatusKeys = createQueryKeys('vessel-statuses')

export const driverKeys = createQueryKeys('drivers')

// ── Contracts ─────────────────────────────────────────────────────────────────
export const contractKeys = createQueryKeys('contracts')

export const contractTransportRateKeys = {
  all: (contractId: number) => ['contracts', contractId, 'transport-rates'] as const,
  lists: (contractId: number) =>
    [...contractTransportRateKeys.all(contractId), 'list'] as const,
  list: (contractId: number, params?: unknown) =>
    [...contractTransportRateKeys.lists(contractId), params] as const,
}

export const contractServiceRateKeys = {
  all: (contractId: number) => ['contracts', contractId, 'service-rates'] as const,
  lists: (contractId: number) => [...contractServiceRateKeys.all(contractId), 'list'] as const,
  list: (contractId: number, params?: unknown) =>
    [...contractServiceRateKeys.lists(contractId), params] as const,
}

export const carrierContractKeys = createQueryKeys('carrier-contracts')

export const carrierContractRateKeys = {
  all: (contractId: number, kind: 'transport-rates' | 'service-rates') =>
    ['carrier-contracts', contractId, kind] as const,
  list: (contractId: number, kind: 'transport-rates' | 'service-rates', params?: unknown) =>
    [...carrierContractRateKeys.all(contractId, kind), 'list', params] as const,
}

export const contractDocumentKeys = {
  all: (contractId: number, owner: 'contract' | 'carrier-contract' = 'contract') =>
    [owner === 'carrier-contract' ? 'carrier-contracts' : 'contracts', contractId, 'documents'] as const,
  lists: (contractId: number, owner?: 'contract' | 'carrier-contract') =>
    [...contractDocumentKeys.all(contractId, owner), 'list'] as const,
  list: (contractId: number, params?: unknown, owner?: 'contract' | 'carrier-contract') =>
    [...contractDocumentKeys.lists(contractId, owner), params] as const,
}

// ── Shipments ─────────────────────────────────────────────────────────────────
export const shipmentKeys = {
  ...createQueryKeys('shipments'),
  containers: (shipmentId: number) => ['shipments', shipmentId, 'containers'] as const,
  documents: (shipmentId: number) => ['shipments', shipmentId, 'documents'] as const,
  deliveryDetails: (shipmentId: number) =>
    ['shipments', shipmentId, 'delivery-details'] as const,
  transportReadiness: (shipmentId: number) =>
    ['shipments', shipmentId, 'transport-readiness'] as const,
  activity: (shipmentId: number, params?: unknown) =>
    ['shipments', shipmentId, 'activity', params] as const,
}

export const notificationKeys = {
  all: ['notifications'] as const,
  lists: () => [...notificationKeys.all, 'list'] as const,
  list: (params?: unknown) => [...notificationKeys.lists(), params] as const,
  unreadCount: () => [...notificationKeys.all, 'unread-count'] as const,
}

export const todoKeys = {
  ...createQueryKeys('todos'),
  my: (params?: unknown) => ['todos', 'my', params] as const,
}

export const attachmentNameKeys = createQueryKeys('attachment-names')

export const shipmentAttachmentKeys = {
  all: ['shipment-attachments'] as const,
  lists: (shipmentId?: number) =>
    [...shipmentAttachmentKeys.all, 'list', shipmentId] as const,
}

// ── Attachments ───────────────────────────────────────────────────────────────
export const attachmentKeys = createQueryKeys('attachments')

// ── Users & RBAC ─────────────────────────────────────────────────────────────
export const userKeys = {
  ...createQueryKeys('users'),
  access: (userId: number) => ['users', 'detail', userId, 'access'] as const,
  yards: (userId: number) => ['users', 'detail', userId, 'yards'] as const,
}
export const roleKeys = createQueryKeys('roles')
export const permissionKeys = {
  ...createQueryKeys('permissions'),
  all: (params?: unknown) => ['permissions', 'all', params] as const,
}

// ── Yards ─────────────────────────────────────────────────────────────────────
export const yardKeys = createQueryKeys('yards')

export const yardSlotKeys = {
  all: (yardId: number) => ['yards', yardId, 'yard-slots'] as const,
  map: (yardId: number) => ['yards', yardId, 'yard-slots', 'map'] as const,
  mapSearch: (yardId: number, term: string) => ['yards', yardId, 'yard-slots', 'map-search', term] as const,
  zones: (yardId: number) => ['yards', yardId, 'yard-slots', 'zones'] as const,
  lists: (yardId: number) => ['yards', yardId, 'yard-slots', 'list'] as const,
  list: (yardId: number, params?: Record<string, unknown>) =>
    ['yards', yardId, 'yard-slots', 'list', params] as const,
  details: (yardId: number) => ['yards', yardId, 'yard-slots', 'detail'] as const,
  detail: (yardId: number, id: number) => ['yards', yardId, 'yard-slots', 'detail', id] as const,
}

// ── Yard Entries / Exits ──────────────────────────────────────────────────────
export const yardEntryKeys = createQueryKeys('yard-entries')
export const yardExitKeys = createQueryKeys('yard-exits')

// ── Yard Service Rates ────────────────────────────────────────────────────────
export const yardServiceRateKeys = createQueryKeys('yard-service-rates')
export const yardServiceCatalogKeys = {
  ...createQueryKeys('yard-services'),
  options: ['yard-services', 'options'] as const,
}
export const yardContainerTypeKeys = {
  ...createQueryKeys('yard-container-types'),
  options: ['yard-container-types', 'options'] as const,
}
export const yardEntryChargeKeys = {
  all: (entryId: number) => ['yard-entries', entryId, 'services'] as const,
}


// ── Transport ─────────────────────────────────────────────────────────────────
export const transportCarrierKeys = createQueryKeys('transport-carriers')
export const driverAllowanceRateKeys = createQueryKeys('driver-allowance-rates')
export const driverServiceAllowanceKeys = createQueryKeys('driver-service-allowances')

export const transportDriverKeys = {
  ...createQueryKeys('transport-drivers'),
  availability: (id: number) => ['transport-drivers', 'detail', id, 'availability'] as const,
}
export const transportVehicleKeys = {
  ...createQueryKeys('transport-vehicles'),
  availability: (id: number) => ['transport-vehicles', 'detail', id, 'availability'] as const,
  driverAssignments: (id: number) => ['transport-vehicles', 'detail', id, 'driver-assignments'] as const,
}
export const transportLocationKeys = createQueryKeys('transport-locations')

export const transportTripStepKeys = createQueryKeys('transport-trip-steps')

export const driverTripKeys = createQueryKeys('driver-trips')

export const transportWorkQueueKeys = createQueryKeys('transport-work-queue')

export const transportOrderKeys = {
  ...createQueryKeys('transport-orders'),
  containers: (id: number) => ['transport-orders', 'detail', id, 'containers'] as const,
  containerProgress: (id: number) =>
    ['transport-orders', 'detail', id, 'container-progress'] as const,
  containerMovements: (orderId: number, containerId: number) =>
    ['transport-orders', 'detail', orderId, 'containers', containerId, 'movements'] as const,
  costSummary: (id: number) => ['transport-orders', 'detail', id, 'cost-summary'] as const,
  billingReadiness: (id: number) =>
    ['transport-orders', 'detail', id, 'billing-readiness'] as const,
}

/** Empties — delivered containers whose empty is not handed back yet. */
export const transportEmptyReturnKeys = createQueryKeys('transport-empty-returns')

export const transportTripKeys = {
  ...createQueryKeys('transport-trips'),
  statusHistory: (id: number) => ['transport-trips', 'detail', id, 'status-history'] as const,
  containers: (id: number) => ['transport-trips', 'detail', id, 'containers'] as const,
}

export const transportPodKeys = {
  all: ['transport-pod'] as const,
  /** Prefix: invalidating this refreshes list + per-container details for the trip. */
  byTrip: (tripId: number) => ['transport-pod', 'trip', tripId] as const,
  list: (tripId: number) => ['transport-pod', 'trip', tripId, 'list'] as const,
  detail: (tripId: number, containerId?: number | null) =>
    ['transport-pod', 'trip', tripId, 'detail', containerId ?? 'trip'] as const,
  /** Order-level POD templates (available before Trip). */
  byOrder: (orderId: number) => ['transport-pod', 'order', orderId] as const,
  orderList: (orderId: number) => ['transport-pod', 'order', orderId, 'list'] as const,
  orderDetail: (orderId: number, podId: number) =>
    ['transport-pod', 'order', orderId, 'detail', podId] as const,
}

export const transportExpenseKeys = {
  all: ['transport-expenses'] as const,
  lists: () => ['transport-expenses', 'list'] as const,
  list: (tripId: number, params?: unknown) =>
    ['transport-expenses', 'list', tripId, params] as const,
  details: () => ['transport-expenses', 'detail'] as const,
  detail: (tripId: number, expenseId: number) =>
    ['transport-expenses', 'detail', tripId, expenseId] as const,
}

// ── Management ────────────────────────────────────────────────────────────────
/** Accounting: shipments and the services billed on them. */
export const accountingKeys = {
  all: ['accounting'] as const,
  accounts: () => [...accountingKeys.all, 'accounts'] as const,
  accountsTree: (of: string) => [...accountingKeys.all, 'accounts', 'tree', of] as const,
  serviceList: (params?: object) => [...accountingKeys.all, 'services', params ?? {}] as const,
  expenses: (itemId: number) => [...accountingKeys.all, 'expenses', itemId] as const,
  parties: (type: string) => [...accountingKeys.all, 'parties', type] as const,
  accountOptions: (kinds: readonly string[]) => [...accountingKeys.all, 'accounts', 'options', kinds.join(',')] as const,
  shipments: (params?: object) => [...accountingKeys.all, 'shipments', params ?? {}] as const,
  shipment: (shipmentId: number) => [...accountingKeys.all, 'shipment', shipmentId] as const,
  services: (shipmentId: number) => [...accountingKeys.all, 'shipment', shipmentId, 'services'] as const,
  contractPrice: (shipmentId: number, serviceId: number) =>
    [...accountingKeys.all, 'shipment', shipmentId, 'price', serviceId] as const,
}

export const managementKeys = {
  all: ['management'] as const,
  commandCenter: () => [...managementKeys.all, 'command-center'] as const,
  exceptions: (params?: unknown) => [...managementKeys.all, 'exceptions', params] as const,
  workloads: () => [...managementKeys.all, 'workloads'] as const,
  settings: (group: string) => [...managementKeys.all, 'settings', group] as const,
  search: (query: string) => [...managementKeys.all, 'search', query] as const,
  auditLogs: (params?: unknown) => [...managementKeys.all, 'audit-logs', params] as const,
  accessControlOverview: () => [...managementKeys.all, 'access-control', 'overview'] as const,
  accessControlUsers: (params?: unknown) =>
    [...managementKeys.all, 'access-control', 'users', params] as const,
  accessControlUser: (id: number) =>
    [...managementKeys.all, 'access-control', 'user', id] as const,
  accessControlRoleCompare: (roles: string[]) =>
    [...managementKeys.all, 'access-control', 'roles-compare', roles] as const,
}
