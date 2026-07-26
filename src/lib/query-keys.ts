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
export const clientKeys = createQueryKeys('clients')
export const clientBranchKeys = createQueryKeys('client-branches')
export const supplierKeys = createQueryKeys('suppliers')
export const freightForwarderKeys = createQueryKeys('freight-forwarders')
export const portKeys = createQueryKeys('ports')
export const terminalKeys = createQueryKeys('terminals')
export const shippingLineKeys = createQueryKeys('shipping-lines')
export const shipmentStatusKeys = createQueryKeys('shipment-statuses')
export const clearanceStatusKeys = createQueryKeys('clearance-statuses')
export const vesselStatusKeys = createQueryKeys('vessel-statuses')

export const driverKeys = createQueryKeys('drivers')

// ── Shipments ─────────────────────────────────────────────────────────────────
export const shipmentKeys = {
  ...createQueryKeys('shipments'),
  containers: (shipmentId: number) => ['shipments', shipmentId, 'containers'] as const,
  statusLogs: (shipmentId: number) => ['shipments', shipmentId, 'status-logs'] as const,
  attachments: (shipmentId: number) => ['shipments', shipmentId, 'attachments'] as const,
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

// ── Daily Updates ─────────────────────────────────────────────────────────────
export const dailyUpdateKeys = {
  ...createQueryKeys('daily-updates'),
  history: (shipmentId: number) => ['daily-updates', 'history', shipmentId] as const,
}

// ── Transport ─────────────────────────────────────────────────────────────────
export const transportCarrierKeys = createQueryKeys('transport-carriers')
export const transportDriverKeys = createQueryKeys('transport-drivers')
export const transportVehicleKeys = createQueryKeys('transport-vehicles')
export const transportLocationKeys = createQueryKeys('transport-locations')

export const transportOrderKeys = {
  ...createQueryKeys('transport-orders'),
  billingSummary: (id: number) => ['transport-orders', 'detail', id, 'billing-summary'] as const,
}
