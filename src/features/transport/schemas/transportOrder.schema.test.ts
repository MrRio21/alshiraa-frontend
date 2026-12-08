import { describe, expect, it } from 'vitest'
import {
  createTransportOrderFromShipmentFormToPayload,
  createTransportOrderFromShipmentSchema,
  EMPTY_TRANSPORT_ORDER_EXECUTION_FORM,
  transportOrderContainerToPlanningForm,
  transportOrderToPlanningForm,
  updateTransportOrderPlanningFormToPayload,
} from './transportOrder.schema'
import type { TransportOrder, TransportOrderContainer } from '../types/transportOrder.type'

const validForm = {
  pickup_place_id: 4,
  delivery_place_id: 9,
  pickup_location_id: 11,
  delivery_location_id: null,
  pickup_location_url: '',
  location_url: 'https://maps.google.com/?q=delivery',
  receiver_name: 'أحمد',
  receiver_phone: '0500000000',
}

describe('transport order planning payloads', () => {
  it('accepts create-order planning data without a selling price', () => {
    const parsed = createTransportOrderFromShipmentSchema.safeParse({
      ...EMPTY_TRANSPORT_ORDER_EXECUTION_FORM,
      ...validForm,
    })
    expect(parsed.success).toBe(true)
  })

  it('rejects create-order data that is missing pickup or delivery city', () => {
    expect(
      createTransportOrderFromShipmentSchema.safeParse({
        ...validForm,
        pickup_place_id: 0,
      }).success
    ).toBe(false)
    expect(
      createTransportOrderFromShipmentSchema.safeParse({
        ...validForm,
        delivery_place_id: 0,
      }).success
    ).toBe(false)
  })

  it('builds a create payload with planning and execution fields — no pricing, cargo or contacts', () => {
    const payload = createTransportOrderFromShipmentFormToPayload(32, {
      ...EMPTY_TRANSPORT_ORDER_EXECUTION_FORM,
      ...validForm,
      execution_type: 'external',
      carrier_id: 5,
      priority: 2,
      instructions: ' Gate 3 ',
    })
    expect(payload).toEqual({
      shipment_id: 32,
      pickup_place_id: 4,
      delivery_place_id: 9,
      pickup_location_id: 11,
      delivery_location_id: undefined,
      // Cleared in the prefilled form → null, so the backend clears it too.
      pickup_location_url: null,
      location_url: 'https://maps.google.com/?q=delivery',
      receiver_name: 'أحمد',
      receiver_phone: '0500000000',
      execution_type: 'external',
      carrier_id: 5,
      priority: 2,
      required_pickup_at: null,
      required_delivery_at: null,
      instructions: 'Gate 3',
      notes: undefined,
    })
    expect(payload).not.toHaveProperty('customer_price')
    expect(payload).not.toHaveProperty('currency_code')
    expect(payload).not.toHaveProperty('contract_minimum_price')
    expect(payload).not.toHaveProperty('carrier_cost')
    // Cargo comes from the shipment; the receiver is the warehouse contact.
    expect(payload).not.toHaveProperty('cargo_description')
    expect(payload).not.toHaveProperty('warehouse_contact_name')
    expect(payload).not.toHaveProperty('assigned_to')
  })

  it('drops the carrier for company execution and converts local dates to ISO', () => {
    const payload = createTransportOrderFromShipmentFormToPayload(32, {
      ...EMPTY_TRANSPORT_ORDER_EXECUTION_FORM,
      ...validForm,
      carrier_id: 5,
      required_pickup_at: '2026-12-10T08:30',
    })
    expect(payload.carrier_id).toBeUndefined()
    expect(payload.required_pickup_at).toBe(new Date('2026-12-10T08:30').toISOString())
  })

  it('requires a carrier for external execution and delivery after pickup', () => {
    const base = { ...EMPTY_TRANSPORT_ORDER_EXECUTION_FORM, ...validForm }
    const noCarrier = createTransportOrderFromShipmentSchema.safeParse({ ...base, execution_type: 'external' })
    expect(noCarrier.success).toBe(false)
    expect(noCarrier.error!.issues[0].path).toEqual(['carrier_id'])

    const backwards = createTransportOrderFromShipmentSchema.safeParse({
      ...base,
      required_pickup_at: '2026-12-10T10:00',
      required_delivery_at: '2026-12-10T09:00',
    })
    expect(backwards.success).toBe(false)
    expect(backwards.error!.issues[0].path).toEqual(['required_delivery_at'])

    expect(createTransportOrderFromShipmentSchema.safeParse(base).success).toBe(true)
  })

  it('builds an update payload with planning fields only', () => {
    const payload = updateTransportOrderPlanningFormToPayload(validForm)
    expect(payload).toEqual({
      pickup_place_id: 4,
      delivery_place_id: 9,
      pickup_location_id: 11,
      delivery_location_id: null,
      pickup_location_url: null,
      location_url: 'https://maps.google.com/?q=delivery',
      receiver_name: 'أحمد',
      receiver_phone: '0500000000',
    })
    expect(payload).not.toHaveProperty('customer_price')
    expect(payload).not.toHaveProperty('contract_minimum_price')
    expect(payload).not.toHaveProperty('carrier_cost')
  })

  it('maps an existing order into default planning form values', () => {
    const form = transportOrderToPlanningForm({
      pickup_place_id: 4,
      delivery_place_id: 9,
      pickup_location_id: 11,
      receiver_name: 'أحمد',
      receiver_phone: '0500000000',
      location_url: 'https://maps.google.com/?q=delivery',
    } as TransportOrder)
    expect(form.pickup_place_id).toBe(4)
    expect(form.delivery_place_id).toBe(9)
    expect(form.receiver_name).toBe('أحمد')
  })

  it('maps nested container locations when location_id is omitted', () => {
    const form = transportOrderContainerToPlanningForm({
      pickup: { city_id: 4, location: { id: 11, name: 'ميناء جدة' } },
      delivery: { city_id: 9, location: { id: 20, name: 'مستودع العميل' } },
    } as TransportOrderContainer)
    expect(form.pickup_location_id).toBe(11)
    expect(form.delivery_location_id).toBe(20)
  })
})
