import { describe, expect, it } from 'vitest'
import {
  isHistoryGroupDeliverySettled,
  tripKeepsShipmentActive,
  type TripHistoryGroup,
} from './transportTripHistory.helpers'
import type { TransportTrip } from '../types/transportTrip.type'

function trip(overrides: Partial<TransportTrip> & { orderStatus?: string }): TransportTrip {
  const { orderStatus = 'completed', ...rest } = overrides
  return {
    id: 1,
    status: 'completed',
    destination_type: 'customer',
    pod_required: true,
    pod_status: 'finalized',
    pod_signed: true,
    transport_order: { id: 9, order_number: 'TO-9', status: orderStatus },
    ...rest,
  } as unknown as TransportTrip
}

function group(trips: TransportTrip[]): TripHistoryGroup {
  return { trips } as unknown as TripHistoryGroup
}

describe('shipment completion in the trips history', () => {
  it('is completed only when the order is completed and every POD is finalized and signed', () => {
    expect(isHistoryGroupDeliverySettled(group([trip({})]))).toBe(true)
  })

  it('stays active while another container of the shipment is still pending', () => {
    // One container delivered with a signed POD, but the order is still running.
    const done = trip({ orderStatus: 'in_progress' })
    expect(isHistoryGroupDeliverySettled(group([done]))).toBe(false)
    expect(tripKeepsShipmentActive(done)).toBe(true)
  })

  it('stays active when the signed POD is missing, even if the POD is finalized', () => {
    const unsigned = trip({ pod_signed: false })
    expect(isHistoryGroupDeliverySettled(group([unsigned]))).toBe(false)
    expect(tripKeepsShipmentActive(unsigned)).toBe(true)
  })

  it('stays active when the POD is not finalized', () => {
    const draft = trip({ pod_status: 'draft' })
    expect(isHistoryGroupDeliverySettled(group([draft]))).toBe(false)
    expect(tripKeepsShipmentActive(draft)).toBe(true)
  })

  it('does not ask for a POD on yard movements', () => {
    const yard = trip({ destination_type: 'company_yard', pod_status: 'none', pod_signed: false })
    expect(isHistoryGroupDeliverySettled(group([yard]))).toBe(true)
    expect(tripKeepsShipmentActive(yard)).toBe(false)
  })

  it('a running trip is never treated as completed', () => {
    expect(isHistoryGroupDeliverySettled(group([trip({}), trip({ id: 2, status: 'in_transit' })]))).toBe(false)
  })
})
