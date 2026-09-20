import { describe, expect, it } from 'vitest'
import { toShipmentPayload, toShipmentUpdatePayload } from './shipmentPayload'
import { createShipmentDefaults } from './shipmentFormUtils'
import type { ShipmentFormInput } from '../schemas/shipment.schema'
import {
  isEligibleToFinishWithoutTransport,
  isReadyForClearanceStatus,
  isTransportNotRequired,
  transportRequirementLabel,
} from './shipmentTransportRequirement'
import {
  canUploadShipmentInvoices,
  canViewShipmentInvoices,
  hasDeliveryOrderInvoice,
  isClientAuthUser,
} from './shipmentInvoiceAccess'
import type { AuthUser } from '@/features/auth/types/auth.type'
import type { ShipmentCharge } from '../types/clearanceWorkflow.type'
import type { Shipment } from '../types/shipment.type'

function form(overrides: Partial<ShipmentFormInput> = {}): ShipmentFormInput {
  return {
    ...createShipmentDefaults(),
    transaction_number: 'TXN-1',
    client_id: 7,
    bl_number: 'BL-PRIMARY',
    ...overrides,
  }
}

describe('H B/L payload', () => {
  it('omits secondary_bl_number on create when cargo is not bulk', () => {
    const payload = toShipmentPayload(form({ secondary_bl_number: 'BL-SECONDARY' }))
    expect(payload.bl_number).toBe('BL-PRIMARY')
    expect(payload.secondary_bl_number).toBeUndefined()
  })

  it('omits secondary_bl_number on create when bulk but empty', () => {
    const payload = toShipmentPayload(form({ cargo_form: 'bulk', secondary_bl_number: '' }))
    expect(payload.secondary_bl_number).toBeUndefined()
  })

  it('sends secondary_bl_number on create for bulk cargo', () => {
    const payload = toShipmentPayload(
      form({ cargo_form: 'bulk', secondary_bl_number: 'BL-SECONDARY' })
    )
    expect(payload.secondary_bl_number).toBe('BL-SECONDARY')
  })

  it('clears secondary_bl_number on update when cargo is not bulk', () => {
    const payload = toShipmentUpdatePayload(form({ secondary_bl_number: 'BL-SECONDARY' }), 7)
    expect(payload.secondary_bl_number).toBeNull()
  })

  it('clears secondary_bl_number on update when bulk is emptied', () => {
    const payload = toShipmentUpdatePayload(form({ cargo_form: 'bulk', secondary_bl_number: '  ' }), 7)
    expect(payload.secondary_bl_number).toBeNull()
  })

  it('sends operation_assignee_id on create when selected', () => {
    const payload = toShipmentPayload(form({ operation_assignee_id: 42 }))
    expect(payload.operation_assignee_id).toBe(42)
  })

  it('omits operation_assignee_id from update payload', () => {
    const payload = toShipmentUpdatePayload(form({ operation_assignee_id: 42 }), 7)
    expect(payload.operation_assignee_id).toBeUndefined()
  })

  it('omits transaction_number on update unless developer or super-admin', () => {
    expect(toShipmentUpdatePayload(form(), 7).transaction_number).toBeUndefined()
    expect(
      toShipmentUpdatePayload(form(), 7, { canEditTransactionNumber: true }).transaction_number
    ).toBe('TXN-1')
  })
})

describe('transport not required', () => {
  it('reads nested transport.required and status', () => {
    expect(
      isTransportNotRequired({
        transport_required: true,
        transport: { required: false, status: 'not_required' },
      })
    ).toBe(true)
    expect(
      isTransportNotRequired({
        transport_required: true,
        transport: { required: true, status: 'required' },
      })
    ).toBe(false)
  })

  it('uses the user-facing clearance-only label', () => {
    expect(
      transportRequirementLabel({
        transport_required: false,
        transport: { required: false, status: 'not_required' },
      })
    ).toBe('تخليص فقط — النقل غير مطلوب')
  })

  it('requires Ready for Clearance before finish-without-transport', () => {
    const shipment = {
      current_stage: 'follow_up',
      transport_required: true,
      transport: { required: true, status: 'required' },
    } as Pick<Shipment, 'current_stage' | 'transport' | 'transport_required'>

    expect(
      isEligibleToFinishWithoutTransport({
        shipment,
        canTransfer: true,
        followUp: { clearance_status: { name_en: 'Inspection' } } as never,
      })
    ).toBe(false)

    expect(
      isEligibleToFinishWithoutTransport({
        shipment,
        canTransfer: true,
        followUp: { clearance_status: { name_en: 'Ready for Clearance', name_ar: 'جاهز للتخليص' } } as never,
      })
    ).toBe(true)

    expect(isReadyForClearanceStatus({ name_en: 'Ready for Clearance' })).toBe(true)
  })
})

describe('shipment invoices access', () => {
  const client: AuthUser = {
    id: 1,
    name: 'Client',
    email: 'c@example.com',
    status: 1,
    status_label: 'active',
    roles: ['client'],
    permissions: ['shipment-invoices.index', 'shipment-invoices.store', 'shipment-invoices.show'],
  }

  it('never shows internal invoices to clients', () => {
    expect(isClientAuthUser(client)).toBe(true)
    expect(canViewShipmentInvoices(client, () => true)).toBe(false)
    expect(canUploadShipmentInvoices(client, () => true)).toBe(false)
  })

  it('detects a delivery-order invoice among generic invoices', () => {
    const invoices = [
      { id: 1, charge_type: { code: 'sal_fee', name_ar: 'SAL' }, has_invoice: true },
      { id: 2, charge_type: { code: 'delivery_order_fee', name_ar: 'إذن' }, has_invoice: true },
    ] as ShipmentCharge[]
    expect(hasDeliveryOrderInvoice(invoices)).toBe(true)
    expect(hasDeliveryOrderInvoice(invoices.slice(0, 1))).toBe(false)
  })
})
