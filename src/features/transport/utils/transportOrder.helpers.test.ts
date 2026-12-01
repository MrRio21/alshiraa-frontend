import { describe, expect, it } from 'vitest'
import {
  canEditTransportOrderDefaults,
  getTransportOrderAvailableActions,
  planningLocationSelectFallback,
  planningPointLocationId,
} from './transportOrder.helpers'

const permissions = {
  canView: true,
  canCreate: true,
  canUpdate: true,
  canAssign: true,
  canCancel: true,
}

describe('planning point location helpers', () => {
  it('uses nested location.id when location_id is missing', () => {
    expect(
      planningPointLocationId({
        location: { id: 20 },
      })
    ).toBe(20)
    expect(
      planningPointLocationId({
        location_id: 8,
        location: { id: 20 },
      })
    ).toBe(8)
    expect(planningPointLocationId({ location_id: 0, location: { id: 0 } })).toBeNull()
  })

  it('builds a location select fallback from the nested location', () => {
    expect(
      planningLocationSelectFallback({
        id: 20,
        name: 'مستودع العميل',
      })
    ).toEqual({ id: 20, name: 'مستودع العميل' })
    expect(planningLocationSelectFallback({ id: 0, name: 'مستودع' })).toBeNull()
  })
})

describe('transport order default planning helpers', () => {
  it('allows default planning edits until the order is completed or cancelled', () => {
    expect(canEditTransportOrderDefaults('draft')).toBe(true)
    expect(canEditTransportOrderDefaults('ready')).toBe(true)
    expect(canEditTransportOrderDefaults('assigned')).toBe(true)
    expect(canEditTransportOrderDefaults('in_progress')).toBe(true)
    expect(canEditTransportOrderDefaults('completed')).toBe(false)
    expect(canEditTransportOrderDefaults('cancelled')).toBe(false)
  })

  it('exposes canEditDefaults from available actions', () => {
    expect(
      getTransportOrderAvailableActions({ status: 'in_progress', trips_count: 1 }, permissions)
        .canEditDefaults
    ).toBe(true)
    expect(
      getTransportOrderAvailableActions({ status: 'completed', trips_count: 1 }, permissions)
        .canEditDefaults
    ).toBe(false)
  })
})

describe('cancelling an order', () => {
  it('is offered while no trip has moved', () => {
    expect(
      getTransportOrderAvailableActions({ status: 'assigned', trips_count: 1, has_started_trip: false }, permissions)
        .canCancel
    ).toBe(true)
  })

  it('is hidden once a trip has moved or finished', () => {
    expect(
      getTransportOrderAvailableActions({ status: 'in_progress', trips_count: 1, has_started_trip: true }, permissions)
        .canCancel
    ).toBe(false)
  })
})
