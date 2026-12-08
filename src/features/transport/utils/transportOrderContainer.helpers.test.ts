import { describe, expect, it } from 'vitest'
import { getBillingRequirementDisplay } from '../constants/billingReadiness.constants'
import { transportOrderContainerPlanningFormToPayload } from '../schemas/transportOrder.schema'
import {
  buildContainerWorkspaceRows,
  containerProgressSummaryItems,
  getContainerOperationalStatusLabel,
  getContainerOperationalTone,
  resolveContainerPrimaryAction,
  transportContainerDispatchPath,
  transportOrderDailyPath,
} from './containerWorkspace.helpers'
import {
  canEditContainerPlanning,
  canEditContainerPrice,
  CONTAINER_ASSIGNMENT_BLOCKED_MESSAGE,
  containerNeedsPriceBeforeDispatch,
  containerPlanningSourceLabel,
  formatContainerCustomerPrice,
  formatContainerDestination,
  hasContainerCustomerPrice,
} from './transportOrderContainer.helpers'
import type { TransportOrderContainer } from '../types/transportOrder.type'
import type { TransportContainerProgress } from '../types/transportTripContainer.type'

function makeContainer(
  overrides: Partial<TransportOrderContainer> & Pick<TransportOrderContainer, 'id' | 'shipment_container_id'>
): TransportOrderContainer {
  return {
    transport_order_id: 10,
    created_at: '',
    updated_at: '',
    pickup: { city_id: 1, uses_order_defaults: true },
    delivery: { city_id: 2, uses_order_defaults: true },
    uses_order_receiver_defaults: true,
    operational_status: 'unplanned',
    ...overrides,
  }
}

describe('per-container customer price', () => {
  it('treats missing or zero price as unset', () => {
    expect(hasContainerCustomerPrice({ customer_price: null })).toBe(false)
    expect(hasContainerCustomerPrice({ customer_price: '' })).toBe(false)
    expect(hasContainerCustomerPrice({ customer_price: 0 })).toBe(false)
    expect(hasContainerCustomerPrice({ customer_price: '0.00' })).toBe(false)
    expect(formatContainerCustomerPrice(null)).toBe('السعر غير محدد')
    expect(containerNeedsPriceBeforeDispatch({ customer_price: null })).toBe(true)
  })

  it('formats each container price independently', () => {
    const a = formatContainerCustomerPrice(1200, 'SAR')
    const b = formatContainerCustomerPrice('1600.5', 'SAR')
    expect(a).not.toBe(b)
    expect(a).toContain('SAR')
    expect(b).toContain('SAR')
    expect(a).not.toBe('السعر غير محدد')
    expect(hasContainerCustomerPrice({ customer_price: 1200 })).toBe(true)
    expect(hasContainerCustomerPrice({ customer_price: '1600.50' })).toBe(true)
  })
})

describe('container planning source labels', () => {
  it('shows order-default wording when all default flags remain true', () => {
    expect(
      containerPlanningSourceLabel(
        makeContainer({
          id: 1,
          shipment_container_id: 11,
        })
      )
    ).toBe('بيانات أمر النقل')
  })

  it('shows custom wording when any planning flag is overridden', () => {
    expect(
      containerPlanningSourceLabel(
        makeContainer({
          id: 2,
          shipment_container_id: 12,
          delivery: { city_id: 9, uses_order_defaults: false },
        })
      )
    ).toBe('بيانات مخصصة')
    expect(
      containerPlanningSourceLabel(
        makeContainer({
          id: 3,
          shipment_container_id: 13,
          uses_order_receiver_defaults: false,
        })
      )
    ).toBe('بيانات مخصصة')
  })
})

describe('AT_YARD display mapping', () => {
  it('never maps at_yard to unplanned, delivered, or completed', () => {
    expect(getContainerOperationalTone('at_yard')).toBe('at_yard')
    expect(getContainerOperationalTone('moving', 'at_yard')).toBe('at_yard')
    expect(getContainerOperationalTone('unplanned', 'at_yard')).toBe('at_yard')
    expect(getContainerOperationalStatusLabel('at_yard')).toBe('في الساحة')
    expect(getContainerOperationalStatusLabel('unplanned')).toBe('بانتظار التجهيز')
    expect(getContainerOperationalStatusLabel('planned')).toBe('جاهزة للنقل')
    expect(getContainerOperationalStatusLabel('completed')).toBe('مكتملة')
    expect(getContainerOperationalStatusLabel('at_yard')).not.toBe('لم يتم التخطيط')
    expect(getContainerOperationalStatusLabel('at_yard')).not.toBe('تم التسليم للعميل')
    expect(getContainerOperationalStatusLabel('at_yard')).not.toBe('اكتمل النقل')
  })

  it('includes at_yard_containers in the progress summary', () => {
    const items = containerProgressSummaryItems({
      total_containers: 3,
      unplanned_containers: 0,
      planned_containers: 1,
      assigned_containers: 0,
      moving_containers: 0,
      at_yard_containers: 2,
      delivered_containers: 0,
      completed_containers: 0,
      progress_percentage: 0,
    })
    expect(items).toEqual(
      expect.arrayContaining([{ key: 'at_yard', count: 2, label: 'في الساحة' }])
    )
    expect(items.find((item) => item.key === 'unplanned')).toBeUndefined()
    expect(items.find((item) => item.key === 'delivered')).toBeUndefined()
    expect(items.find((item) => item.key === 'completed')).toBeUndefined()
  })
})

describe('container edit permissions and lock state', () => {
  it('hides edit capability without a price or update permission', () => {
    expect(canEditContainerPlanning(false, 'unplanned')).toBe(false)
    expect(canEditContainerPrice(false, 'unplanned')).toBe(false)
  })

  it('allows edits only before movement has started', () => {
    expect(canEditContainerPlanning(true, 'unplanned')).toBe(true)
    expect(canEditContainerPlanning(true, 'planned')).toBe(true)
    expect(canEditContainerPlanning(true, 'assigned')).toBe(true)
    expect(canEditContainerPrice(true, 'assigned')).toBe(true)
    expect(canEditContainerPlanning(true, 'moving')).toBe(false)
    expect(canEditContainerPlanning(true, 'at_yard')).toBe(false)
    expect(canEditContainerPrice(true, 'delivered')).toBe(false)
    expect(canEditContainerPrice(true, 'completed')).toBe(false)
  })

  it('honors the backend can_edit_price flag when present', () => {
    expect(canEditContainerPrice(true, 'moving', true)).toBe(true)
    expect(canEditContainerPrice(true, 'unplanned', false)).toBe(false)
  })
})

describe('workspace rows belong to the container', () => {
  it('keeps two containers independent for price and destination', () => {
    const progress: TransportContainerProgress = {
      applicable: true,
      containers: [],
      summary: {
        total_containers: 2,
        unplanned_containers: 2,
        planned_containers: 0,
        assigned_containers: 0,
        moving_containers: 0,
        at_yard_containers: 0,
        delivered_containers: 0,
        completed_containers: 0,
        progress_percentage: 0,
      },
    }
    const rows = buildContainerWorkspaceRows(
      [
        makeContainer({
          id: 1,
          shipment_container_id: 11,
          container_number: 'ABCU1111111',
          customer_price: 1200,
          delivery: {
            city_id: 2,
            city: { id: 2, name_ar: 'جدة' },
            uses_order_defaults: true,
          },
        }),
        makeContainer({
          id: 2,
          shipment_container_id: 12,
          container_number: 'ABCU2222222',
          customer_price: 1600,
          delivery: {
            city_id: 9,
            city: { id: 9, name_ar: 'مكة' },
            uses_order_defaults: false,
          },
        }),
      ],
      progress,
      []
    )

    expect(rows[0].id).toBe(1)
    expect(rows[1].id).toBe(2)
    expect(formatContainerCustomerPrice(rows[0].customer_price)).not.toBe(
      formatContainerCustomerPrice(rows[1].customer_price)
    )
    expect(formatContainerCustomerPrice(rows[0].customer_price)).not.toBe('السعر غير محدد')
    expect(formatContainerDestination(rows[0].container)).toContain('جدة')
    expect(formatContainerDestination(rows[1].container)).toContain('مكة')
    expect(containerPlanningSourceLabel(rows[0].container)).toBe('بيانات أمر النقل')
    expect(containerPlanningSourceLabel(rows[1].container)).toBe('بيانات مخصصة')
  })
})

describe('container planning payload', () => {
  it('sends only changed fields so untouched defaults stay inherited', () => {
    const original = {
      pickup_place_id: 1,
      delivery_place_id: 2,
      pickup_location_id: null,
      delivery_location_id: null,
      pickup_location_url: '',
      location_url: '',
      receiver_name: 'Ali',
      receiver_phone: '0500000000',
    }
    expect(transportOrderContainerPlanningFormToPayload(original, original)).toBeNull()
    expect(
      transportOrderContainerPlanningFormToPayload(
        { ...original, delivery_place_id: 9, receiver_name: 'Makkah Receiver' },
        original
      )
    ).toEqual({
      delivery_place_id: 9,
      receiver_name: 'Makkah Receiver',
    })
  })
})

describe('billing readiness wording', () => {
  it('describes missing per-container prices, not an order-level price', () => {
    expect(getBillingRequirementDisplay('customer_price_missing').label).toBe(
      'يوجد حاويات لم يتم تحديد سعر النقل لها بعد'
    )
    expect(getBillingRequirementDisplay('customer_price_missing').label).not.toContain('سعر العميل غير محدد')
  })
})

describe('old assignment safety', () => {
  it('blocks dispatch until the container selling price is set', () => {
    expect(containerNeedsPriceBeforeDispatch({ customer_price: null })).toBe(true)
    expect(CONTAINER_ASSIGNMENT_BLOCKED_MESSAGE).toBe('سيتم تجهيز النقل بعد استكمال بيانات الحاوية')
  })
})

describe('primary next action and non-container compatibility', () => {
  it('maps missing price, yard continuation, and completed orders', () => {
    expect(
      resolveContainerPrimaryAction({
        progressStatus: 'unplanned',
        trip: null,
        missingPrice: true,
        missingPlanning: false,
        needsLegacyFleet: false,
        podFinalized: false,
      }).kind
    ).toBe('dispatch')
    expect(
      resolveContainerPrimaryAction({
        progressStatus: 'unplanned',
        trip: null,
        missingPrice: false,
        missingPlanning: true,
        needsLegacyFleet: false,
        podFinalized: false,
      }).label
    ).toBe('استكمال البيانات')
    expect(
      resolveContainerPrimaryAction({
        progressStatus: 'at_yard',
        trip: {
          id: 1,
          trip_number: 'T',
          transport_order_id: 10,
          status: 'completed',
          destination_type: 'company_yard',
          created_at: '',
          updated_at: '',
        },
        missingPrice: false,
        missingPlanning: false,
        needsLegacyFleet: false,
        podFinalized: false,
      }).kind
    ).toBe('continue_transport')
    expect(
      resolveContainerPrimaryAction({
        orderStatus: 'completed',
        progressStatus: 'completed',
        trip: {
          id: 2,
          trip_number: 'T2',
          transport_order_id: 10,
          status: 'completed',
          destination_type: 'customer',
          created_at: '',
          updated_at: '',
        },
        missingPrice: false,
        missingPlanning: false,
        needsLegacyFleet: false,
        podFinalized: true,
      }).kind
    ).toBe('none')
  })

  it('keeps non-container cargo on the order details path', () => {
    expect(transportOrderDailyPath(15, false)).toBe('/transport/orders/15')
    expect(transportOrderDailyPath(15, true)).toBe('/transport/orders/15/workspace')
    expect(transportContainerDispatchPath(15, 4)).toBe(
      '/transport/orders/15/containers/4/dispatch'
    )
  })
})
