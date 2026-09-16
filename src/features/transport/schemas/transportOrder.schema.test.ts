import { describe, expect, it } from 'vitest'
import {
  createTransportOrderFromShipmentFormToPayload,
  createTransportOrderFromShipmentSchema,
  transportOrderContainerToPlanningForm,
  transportOrderToPlanningForm,
  updateTransportOrderPlanningFormToPayload,
} from './transportOrder.schema'
import type { TransportOrder, TransportOrderContainer } from '../types/transportOrder.type'

const validForm = {
  pickup_city_id: 4,
  delivery_city_id: 9,
  pickup_location_id: 11,
  delivery_location_id: null,
  pickup_location_url: '',
  location_url: 'https://maps.google.com/?q=delivery',
  receiver_name: 'أحمد',
  receiver_phone: '0500000000',
}

describe('transport order planning payloads', () => {
  it('accepts create-order planning data without a selling price', () => {
    const parsed = createTransportOrderFromShipmentSchema.safeParse(validForm)
    expect(parsed.success).toBe(true)
  })

  it('rejects create-order data that is missing pickup or delivery city', () => {
    expect(
      createTransportOrderFromShipmentSchema.safeParse({
        ...validForm,
        pickup_city_id: 0,
      }).success
    ).toBe(false)
    expect(
      createTransportOrderFromShipmentSchema.safeParse({
        ...validForm,
        delivery_city_id: 0,
      }).success
    ).toBe(false)
  })

  it('builds a create payload with planning fields only', () => {
    const payload = createTransportOrderFromShipmentFormToPayload(32, validForm)
    expect(payload).toEqual({
      shipment_id: 32,
      pickup_city_id: 4,
      delivery_city_id: 9,
      pickup_location_id: 11,
      delivery_location_id: undefined,
      pickup_location_url: undefined,
      location_url: 'https://maps.google.com/?q=delivery',
      receiver_name: 'أحمد',
      receiver_phone: '0500000000',
    })
    expect(payload).not.toHaveProperty('customer_price')
    expect(payload).not.toHaveProperty('currency_code')
    expect(payload).not.toHaveProperty('contract_minimum_price')
    expect(payload).not.toHaveProperty('carrier_cost')
  })

  it('builds an update payload with planning fields only', () => {
    const payload = updateTransportOrderPlanningFormToPayload(validForm)
    expect(payload).toEqual({
      pickup_city_id: 4,
      delivery_city_id: 9,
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
      pickup_city_id: 4,
      delivery_city_id: 9,
      pickup_location_id: 11,
      receiver_name: 'أحمد',
      receiver_phone: '0500000000',
      location_url: 'https://maps.google.com/?q=delivery',
    } as TransportOrder)
    expect(form.pickup_city_id).toBe(4)
    expect(form.delivery_city_id).toBe(9)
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
