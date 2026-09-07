import { describe, expect, it } from 'vitest'
import { getAuditShipmentPath, getAuditTargetPath } from './auditRoutes'

describe('audit target navigation', () => {
  it('maps known entities to existing detail routes', () => {
    expect(getAuditTargetPath({ type: 'shipment', id: 123 })).toBe('/shipments/123')
    expect(getAuditTargetPath({ type: 'user', id: 22 })).toBe('/users/22')
    expect(getAuditTargetPath({ type: 'client', id: 7 })).toBe('/clients/7')
    expect(getAuditTargetPath({ type: 'transport_order', id: 8 })).toBe('/transport/orders/8')
    expect(getAuditTargetPath({ type: 'transport_trip', id: 3 })).toBe('/transport/trips/3')
    expect(getAuditTargetPath({ type: 'contract', id: 4 })).toBe('/contracts/4')
    expect(getAuditTargetPath({ type: 'client_invoice', id: 15 })).toBe('/finance/invoices/15')
  })

  it('leaves unsupported targets non-clickable', () => {
    expect(getAuditTargetPath({ type: 'payment_request', id: 9 })).toBeNull()
    expect(getAuditTargetPath({ type: 'department', id: 2 })).toBeNull()
    expect(getAuditTargetPath({ type: 'unknown', id: 1 })).toBeNull()
    expect(getAuditTargetPath({ type: 'user', id: null })).toBeNull()
  })

  it('builds a shipment deep link from shipment_id', () => {
    expect(getAuditShipmentPath(44)).toBe('/shipments/44')
    expect(getAuditShipmentPath(null)).toBeNull()
  })
})
