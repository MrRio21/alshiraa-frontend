import type { AuditTarget } from '../types/audit.type'

const AUDIT_TARGET_ROUTES: Record<string, (id: number) => string> = {
  shipment: (id) => `/shipments/${id}`,
  user: (id) => `/users/${id}`,
  client: (id) => `/clients/${id}`,
  transport_order: (id) => `/transport/orders/${id}`,
  transport_trip: (id) => `/transport/trips/${id}`,
  contract: (id) => `/contracts/${id}`,
  client_invoice: (id) => `/finance/invoices/${id}`,
  yard: (id) => `/yards/${id}`,
  yard_entry: (id) => `/yard-entries/${id}`,
  agent: (id) => `/agents/${id}`,
  broker: (id) => `/brokers/${id}`,
  role: (id) => `/roles/${id}`,
}

export function getAuditTargetPath(
  target: Pick<AuditTarget, 'type' | 'id'> | null | undefined
): string | null {
  if (!target?.type || target.id == null || target.id <= 0) return null
  const builder = AUDIT_TARGET_ROUTES[target.type]
  return builder ? builder(target.id) : null
}

export function getAuditShipmentPath(shipmentId: number | null | undefined): string | null {
  if (shipmentId == null || shipmentId <= 0) return null
  return `/shipments/${shipmentId}`
}
