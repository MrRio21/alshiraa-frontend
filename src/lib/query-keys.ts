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
export const representativeCoverageAreaKeys = createQueryKeys('representative-coverage-areas')
export const supplierKeys = createQueryKeys('suppliers')
export const freightForwarderKeys = createQueryKeys('freight-forwarders')
export const portKeys = createQueryKeys('ports')
export const terminalKeys = createQueryKeys('terminals')
export const shippingLineKeys = createQueryKeys('shipping-lines')
export const documentTypeKeys = createQueryKeys('document-types')
export const chargeTypeKeys = createQueryKeys('shipment-charge-types')
export const extraServiceTypeKeys = createQueryKeys('shipment-extra-service-types')
export const shipmentUpdateStatusKeys = createQueryKeys('shipment-update-statuses')
/** @deprecated legacy lookup — not in Postman V5; kept for out-of-scope consumers */
export const shipmentStatusKeys = createQueryKeys('shipment-statuses')
export const clearanceStatusKeys = createQueryKeys('clearance-statuses')
export const vesselStatusKeys = createQueryKeys('vessel-statuses')

export const driverKeys = createQueryKeys('drivers')

// ── Contracts ─────────────────────────────────────────────────────────────────
export const contractKeys = createQueryKeys('contracts')

export const contractClearanceRateKeys = {
  all: (contractId: number) => ['contracts', contractId, 'clearance-rates'] as const,
  lists: (contractId: number) =>
    [...contractClearanceRateKeys.all(contractId), 'list'] as const,
  list: (contractId: number, params?: unknown) =>
    [...contractClearanceRateKeys.lists(contractId), params] as const,
}

export const contractTransportRateKeys = {
  all: (contractId: number) => ['contracts', contractId, 'transport-rates'] as const,
  lists: (contractId: number) =>
    [...contractTransportRateKeys.all(contractId), 'list'] as const,
  list: (contractId: number, params?: unknown) =>
    [...contractTransportRateKeys.lists(contractId), params] as const,
}

export const contractDocumentKeys = {
  all: (contractId: number) => ['contracts', contractId, 'documents'] as const,
  lists: (contractId: number) => [...contractDocumentKeys.all(contractId), 'list'] as const,
  list: (contractId: number, params?: unknown) =>
    [...contractDocumentKeys.lists(contractId), params] as const,
}

// ── Shipments ─────────────────────────────────────────────────────────────────
export const shipmentKeys = {
  ...createQueryKeys('shipments'),
  /** All My Shipments lists; include userId in `my()` so session changes cannot reuse another user’s cache. */
  myLists: () => ['shipments', 'my'] as const,
  my: (userId: number, params?: unknown) =>
    ['shipments', 'my', userId, params] as const,
  /** GET /shipments?representative_status=pending|completed */
  representativeLists: () => ['shipments', 'representative'] as const,
  representativeList: (params?: unknown) =>
    ['shipments', 'representative', params] as const,
  containers: (shipmentId: number) => ['shipments', shipmentId, 'containers'] as const,
  contractPrice: (shipmentId: number) =>
    ['shipments', shipmentId, 'contract-price'] as const,
  /** @deprecated legacy status logs — not V5 */
  statusLogs: (shipmentId: number) => ['shipments', shipmentId, 'status-logs'] as const,
  /** @deprecated legacy attachments — not V5 */
  attachments: (shipmentId: number) => ['shipments', shipmentId, 'attachments'] as const,
  stageHistory: (shipmentId: number) =>
    ['shipments', shipmentId, 'stage-history'] as const,
  assignmentHistory: (shipmentId: number) =>
    ['shipments', shipmentId, 'assignment-history'] as const,
  clearance: (shipmentId: number) => ['shipments', shipmentId, 'clearance'] as const,
  documentRequirements: (shipmentId: number) =>
    ['shipments', shipmentId, 'document-requirements'] as const,
  stageRequirements: (shipmentId: number, params?: unknown) =>
    ['shipments', shipmentId, 'stage-requirements', params] as const,
  documents: (shipmentId: number) => ['shipments', shipmentId, 'documents'] as const,
  updates: (shipmentId: number) => ['shipments', shipmentId, 'updates'] as const,
  deliveryDetails: (shipmentId: number) =>
    ['shipments', shipmentId, 'delivery-details'] as const,
  followUp: (shipmentId: number) => ['shipments', shipmentId, 'follow-up'] as const,
  followUpDeliveryOrder: (shipmentId: number) =>
    ['shipments', shipmentId, 'follow-up', 'delivery-order'] as const,
  deliveryOrders: (shipmentId: number) =>
    ['shipments', shipmentId, 'delivery-orders'] as const,
  charges: (shipmentId: number) => ['shipments', shipmentId, 'charges'] as const,
  chargeInvoices: (shipmentId: number) =>
    ['shipments', shipmentId, 'charge-invoices'] as const,
  paymentRequests: (shipmentId: number) =>
    ['shipments', shipmentId, 'payment-requests'] as const,
  transportReadiness: (shipmentId: number) =>
    ['shipments', shipmentId, 'transport-readiness'] as const,
  closureChecks: (shipmentId: number) =>
    ['shipments', shipmentId, 'closure-checks'] as const,
  activity: (shipmentId: number, params?: unknown) =>
    ['shipments', shipmentId, 'activity', params] as const,
}

export const notificationKeys = {
  all: ['notifications'] as const,
  lists: () => [...notificationKeys.all, 'list'] as const,
  list: (params?: unknown) => [...notificationKeys.lists(), params] as const,
  unreadCount: () => [...notificationKeys.all, 'unread-count'] as const,
}

export const financeAccountKeys = {
  all: ['accounts-chart'] as const,
  tree: () => [...financeAccountKeys.all, 'tree'] as const,
  cashBank: () => [...financeAccountKeys.all, 'cash-bank'] as const,
}

export const openingBalanceKeys = {
  all: ['opening-balances'] as const,
  list: () => [...openingBalanceKeys.all, 'list'] as const,
}

export const paymentRequestKeys = {
  ...createQueryKeys('payment-requests'),
  byShipment: (params?: unknown) => [...paymentRequestKeys.all, 'by-shipment', params] as const,
  confirmPreview: (ids: number[]) =>
    [...paymentRequestKeys.all, 'confirm-preview', [...ids].sort((a, b) => a - b)] as const,
}

export const clientInvoiceKeys = {
  ...createQueryKeys('client-invoices'),
  unexportedClearance: (params?: unknown) =>
    ['client-invoices', 'clearance-unexported', params] as const,
  readyToIssueClearance: (params?: unknown) =>
    ['client-invoices', 'clearance-ready-to-issue', params] as const,
  byShipment: (params?: unknown) => ['client-invoices', 'by-shipment', params] as const,
  brokerCommissions: (params?: unknown) => ['client-invoices', 'broker-commissions', params] as const,
}
export const carrierPayableKeys = createQueryKeys('carrier-payables')
export const clientAdvanceKeys = createQueryKeys('client-advances')
export const employeeAdvanceKeys = createQueryKeys('employee-advances')
export const generalExpenseKeys = createQueryKeys('general-expenses')
export const financeTransportExpenseKeys = createQueryKeys('finance-transport-expenses')
export const shipmentExtraServiceKeys = createQueryKeys('shipment-extra-services')
export const todoKeys = {
  ...createQueryKeys('todos'),
  my: (params?: unknown) => ['todos', 'my', params] as const,
}

export const containerExtensionKeys = {
  all: ['containerExtensions'] as const,
  workspace: (params?: unknown) => [...containerExtensionKeys.all, 'workspace', params] as const,
  shipment: (shipmentId: number) => [...containerExtensionKeys.all, 'shipment', shipmentId] as const,
}

export const clientLedgerKeys = {
  all: ['client-ledgers'] as const,
  list: (clientId: number, params?: unknown) =>
    [...clientLedgerKeys.all, clientId, 'list', params] as const,
  summary: (clientId: number) => [...clientLedgerKeys.all, clientId, 'summary'] as const,
}

export const financialReportKeys = {
  all: ['financial-reports'] as const,
  accountStatement: (accountId: number, params?: unknown) =>
    [...financialReportKeys.all, 'account-statement', accountId, params] as const,
  clientStatement: (clientId: number, params?: unknown) =>
    [...financialReportKeys.all, 'client-statement', clientId, params] as const,
  trialBalance: (asOf?: string) => [...financialReportKeys.all, 'trial-balance', asOf] as const,
  profitLoss: (params?: unknown) => [...financialReportKeys.all, 'profit-loss', params] as const,
  balanceSheet: (asOf?: string) => [...financialReportKeys.all, 'balance-sheet', asOf] as const,
  clients: (params?: unknown) => [...financialReportKeys.all, 'clients', params] as const,
  shipments: (params?: unknown) => [...financialReportKeys.all, 'shipments', params] as const,
  uninvoicedFees: (params?: unknown) =>
    [...financialReportKeys.all, 'uninvoiced-fees', params] as const,
  paidReturnedFees: (params?: unknown) =>
    [...financialReportKeys.all, 'paid-returned-fees', params] as const,
  vehicles: (params?: unknown) => [...financialReportKeys.all, 'vehicles', params] as const,
  expenses: (params?: unknown) => [...financialReportKeys.all, 'expenses', params] as const,
}

export const financeSettingKeys = {
  all: ['finance-settings'] as const,
  list: () => [...financeSettingKeys.all, 'list'] as const,
}

export const fiscalYearKeys = {
  all: ['fiscal-years'] as const,
  preview: (year: number) => [...fiscalYearKeys.all, 'preview', year] as const,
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


// ── Transport ─────────────────────────────────────────────────────────────────
export const transportCarrierKeys = createQueryKeys('transport-carriers')
export const transportDriverKeys = {
  ...createQueryKeys('transport-drivers'),
  availability: (id: number) => ['transport-drivers', 'detail', id, 'availability'] as const,
}
export const transportVehicleKeys = {
  ...createQueryKeys('transport-vehicles'),
  availability: (id: number) => ['transport-vehicles', 'detail', id, 'availability'] as const,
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

// ── Company Settings ──────────────────────────────────────────────────────────
export const companySettingsKeys = {
  all: ['company-settings'] as const,
  company: () => [...companySettingsKeys.all, 'company'] as const,
  logo: () => [...companySettingsKeys.all, 'logo'] as const,
}

// ── Management ────────────────────────────────────────────────────────────────
export const managementKeys = {
  all: ['management'] as const,
  commandCenter: () => [...managementKeys.all, 'command-center'] as const,
  exceptions: (params?: unknown) => [...managementKeys.all, 'exceptions', params] as const,
  workloads: () => [...managementKeys.all, 'workloads'] as const,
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
