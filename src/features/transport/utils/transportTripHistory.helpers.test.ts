import { describe, expect, it } from 'vitest'
import {
  historyMainSeaRouteKey,
  historySeaRouteDiffers,
  historyGroupFromRow,
  isHistoryGroupDeliverySettled,
  seaParentSummaryFromOrders,
  tripKeepsShipmentActive,
  type HistorySeaRow,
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

describe('sea container route flags', () => {
  function row(id: number, pickup: string | null, delivery: string | null, toYard = false): HistorySeaRow {
    return {
      shipment_container_id: id,
      transport_order_id: 1,
      container_number: `C${id}`,
      container_size: null,
      container_type: null,
      progressStatus: 'planned',
      trip: null,
      pickupLabel: pickup,
      deliveryLabel: delivery,
      toYard,
      otherMovements: [],
    }
  }

  it('flags only the container whose route differs from the majority', () => {
    const rows = [
      row(1, 'Dammam', 'Riyadh'),
      row(2, 'Dammam', 'Riyadh'),
      row(3, 'Dammam', 'Jeddah'),
      row(4, 'Dammam', 'Company Yard', true),
    ]
    const main = historyMainSeaRouteKey(rows)
    expect(rows.map((item) => historySeaRouteDiffers(item, main))).toEqual([false, false, true, false])
  })
})

describe('collapsed sea group summary', () => {
  it('counts containers from the order summary, not trips', () => {
    const summary = seaParentSummaryFromOrders([
      {
        total_containers: 3,
        unplanned_containers: 1,
        planned_containers: 0,
        assigned_containers: 0,
        moving_containers: 0,
        at_yard_containers: 1,
        delivered_containers: 1,
        completed_containers: 0,
        progress_percentage: 0,
      },
    ])

    expect(summary?.total).toBe(3)
    expect(summary?.deliveredCount).toBe(1)
    expect(summary?.activeCount).toBe(1)
    expect(summary?.pendingCount).toBe(1)
  })

  it('returns null without any summary so trips stay the fallback', () => {
    expect(seaParentSummaryFromOrders([null, undefined])).toBeNull()
  })
})

describe('server history rows', () => {
  it('builds one group per transaction from the server row', () => {
    const group = historyGroupFromRow({
      shipment_id: 9,
      transaction_number: 'GST0002',
      bl_number: '854',
      client: { id: 1, name: 'جلوبال' },
      shipment_mode: 'sea',
      cargo_form: 'container',
      sea_container: true,
      settled: false,
      trips: [
        trip({ id: 1, transport_order_id: 4 }),
        trip({ id: 2, transport_order_id: 4 }),
      ],
    })

    expect(group.key).toBe('shipment:9')
    expect(group.transactionNumber).toBe('GST0002')
    expect(group.clientName).toBe('جلوبال')
    expect(group.seaContainer).toBe(true)
    expect(group.orderIds).toEqual([4])
    expect(group.trips).toHaveLength(2)
  })
})
