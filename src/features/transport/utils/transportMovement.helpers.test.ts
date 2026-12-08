import { describe, expect, it } from 'vitest'
import type { TransportCarrier } from '../types/transportCarrier.types'
import type { TransportOrderContainer } from '../types/transportOrder.type'
import type { TransportTrip } from '../types/transportTrip.type'
import { getExecutableNextStatus } from '../constants/transportTrip.constants'
import { canTransitionTrip } from './transportTrip.helpers'
import {
  buildContainerMovementPayload,
  canOpenContainerDispatch,
  carrierHasLinkedSupplier,
  carrierSupplierDisplayName,
  containerCustomerPriceNeedsSave,
  formatCurrentMovementSummary,
  formatMovementHistoryLine,
  formatMovementRoute,
  getContainerDispatchBlockReason,
  getExecutableNextMovementStatus,
  isLegacyRentedMovement,
  isRentedSelectable,
  isYardDestination,
  movementAllowsFinalCustomerPod,
  movementHistoryOrdered,
  resolveDestinationTypeFromYardToggle,
  resolveNextMovementOrigin,
  selectableMovementExecutionValues,
  tripHasRequiredAssignment,
  validateContainerDispatchPrice,
  validateContainerMovementDraft,
} from './transportMovement.helpers'

function makeContainer(
  overrides: Partial<TransportOrderContainer> = {}
): TransportOrderContainer {
  return {
    id: 1,
    transport_order_id: 10,
    shipment_container_id: 11,
    created_at: '',
    updated_at: '',
    customer_price: 1200,
    pickup: { city_id: 1, uses_order_defaults: true },
    delivery: { city_id: 2, uses_order_defaults: true },
    ...overrides,
  }
}

function makeTrip(overrides: Partial<TransportTrip> = {}): TransportTrip {
  return {
    id: 50,
    trip_number: 'TRP-1',
    transport_order_id: 10,
    status: 'planned',
    created_at: '',
    updated_at: '',
    ...overrides,
  }
}

describe('container dispatch readiness', () => {
  it('lets a priced and planned container open dispatch', () => {
    expect(canOpenContainerDispatch(makeContainer())).toBe(true)
    expect(getContainerDispatchBlockReason(makeContainer())).toBeNull()
  })

  it('lets a container without customer price open preparation', () => {
    expect(getContainerDispatchBlockReason(makeContainer({ customer_price: null }))).toBeNull()
    expect(canOpenContainerDispatch(makeContainer({ customer_price: null }))).toBe(true)
  })

  it('blocks dispatch when destination planning is incomplete', () => {
    expect(
      getContainerDispatchBlockReason(
        makeContainer({ delivery: { city_id: null, uses_order_defaults: true } })
      )
    ).toBe('planning')
  })
})

describe('execution choices', () => {
  it('offers internal and external only and never rented', () => {
    expect(selectableMovementExecutionValues()).toEqual(['internal', 'external'])
    expect(isRentedSelectable()).toBe(false)
    expect(selectableMovementExecutionValues()).not.toContain('rented')
  })
})

describe('movement payloads', () => {
  it('submits a customer internal movement with driver and vehicle', () => {
    expect(
      buildContainerMovementPayload({
        destination_type: 'customer',
        execution_type: 'internal',
        driver_id: 8,
        vehicle_id: 9,
      })
    ).toEqual(
      expect.objectContaining({
        execution_type: 'internal',
        destination_type: 'customer',
        driver_id: 8,
        vehicle_id: 9,
      })
    )
    expect(
      buildContainerMovementPayload({
        destination_type: 'customer',
        execution_type: 'internal',
        driver_id: 8,
        vehicle_id: 9,
        supplier_cost: 500,
        carrier_id: 3,
      }).supplier_cost
    ).toBeUndefined()
  })

  it('submits company_yard and external_yard with the backend field names', () => {
    expect(
      buildContainerMovementPayload({
        destination_type: 'company_yard',
        execution_type: 'internal',
        driver_id: 1,
        vehicle_id: 2,
        company_yard_id: 44,
      })
    ).toEqual(
      expect.objectContaining({
        destination_type: 'company_yard',
        company_yard_id: 44,
        execution_type: 'internal',
      })
    )
    expect(
      buildContainerMovementPayload({
        destination_type: 'external_yard',
        execution_type: 'external',
        carrier_id: 7,
        supplier_cost: 500,
        external_yard_name: 'Third Party Yard',
        external_yard_address: 'Jeddah industrial',
      })
    ).toEqual(
      expect.objectContaining({
        destination_type: 'external_yard',
        execution_type: 'external',
        carrier_id: 7,
        external_yard_name: 'Third Party Yard',
        external_yard_address: 'Jeddah industrial',
      })
    )
  })

  it('requires a linked supplier and cost for external movement', () => {
    const carrier: TransportCarrier = {
      id: 3,
      carrier_code: 'CAR-1',
      name_ar: 'ABC Transport',
      name_en: null,
      contact_person_name: null,
      phone: null,
      email: null,
      cr_number: null,
      vat_number: null,
      city_id: null,
      is_active: true,
      created_at: '',
      updated_at: '',
      supplier_id: null,
      supplier: null,
    }
    expect(
      validateContainerMovementDraft(
        {
          destination_type: 'customer',
          execution_type: 'external',
          carrier_id: 3,
          supplier_cost: 800,
        },
        carrier
      )
    ).toContain('غير مكتملة الإعداد')
    expect(
      validateContainerMovementDraft(
        {
          destination_type: 'customer',
          execution_type: 'internal',
          driver_id: 1,
          vehicle_id: 2,
          delivery_place_id: 2,
        },
        null
      )
    ).toBeNull()
    expect(
      validateContainerMovementDraft(
        {
          destination_type: 'customer',
          execution_type: 'external',
          carrier_id: 3,
          // No carrier cost: the external carrier's price is set in its contract.
          delivery_place_id: 2,
        },
        { ...carrier, supplier_id: 9, supplier: { id: 9, name_ar: 'ABC Transport Supplier' } }
      )
    ).toBeNull()
    expect(
      validateContainerMovementDraft(
        {
          destination_type: 'customer',
          execution_type: 'internal',
          driver_id: 1,
          vehicle_id: 2,
        },
        null
      )
    ).toBe('حدد وجهة التسليم')
  })
})

describe('carrier supplier display', () => {
  it('shows the linked supplier and allows two carriers to share one supplier', () => {
    const supplier = { id: 9, code: 'SUP-1', name_ar: 'مورد مشترك', name: 'Shared' }
    const a: TransportCarrier = {
      id: 1,
      carrier_code: 'CAR-A',
      name_ar: 'ناقل أ',
      name_en: null,
      contact_person_name: null,
      phone: null,
      email: null,
      cr_number: null,
      vat_number: null,
      city_id: null,
      is_active: true,
      created_at: '',
      updated_at: '',
      supplier_id: 9,
      supplier,
    }
    const b: TransportCarrier = { ...a, id: 2, carrier_code: 'CAR-B', name_ar: 'ناقل ب' }
    expect(carrierHasLinkedSupplier(a)).toBe(true)
    expect(carrierSupplierDisplayName(a)).toBe('مورد مشترك')
    expect(carrierSupplierDisplayName(b)).toBe(carrierSupplierDisplayName(a))
  })
})

describe('status transitions', () => {
  it('never sends delivered for a yard movement', () => {
    expect(getExecutableNextStatus('in_transit', 'company_yard')).toBe('at_yard')
    expect(getExecutableNextStatus('in_transit', 'external_yard')).toBe('at_yard')
    expect(getExecutableNextMovementStatus('in_transit', 'company_yard')).not.toBe('delivered')
  })

  it('uses at_yard after in_transit for yard and delivered for customer', () => {
    expect(getExecutableNextStatus('in_transit', 'customer')).toBe('delivered')
    expect(getExecutableNextStatus('in_transit', 'company_yard')).toBe('at_yard')
    expect(getExecutableNextStatus('at_yard', 'company_yard')).toBe('completed')
  })
})

describe('assignment completeness', () => {
  it('treats an external carrier assignment as complete without driver or vehicle', () => {
    const trip = makeTrip({
      execution_mode: 'external',
      execution_type: 'external_carrier',
      carrier_id: 4,
      carrier: { id: 4, name: 'ABC Transport' },
      is_assigned: true,
    })
    expect(tripHasRequiredAssignment(trip)).toBe(true)
    expect(
      formatCurrentMovementSummary(trip)
    ).toBe('شركة النقل: ABC Transport')
    expect(formatCurrentMovementSummary(trip)).not.toContain('لم يكتمل')
  })

  it('renders historical rented movements as a read-only legacy label', () => {
    const trip = makeTrip({ execution_mode: 'rented', execution_type: 'rented' })
    expect(isLegacyRentedMovement(trip)).toBe(true)
    expect(formatCurrentMovementSummary(trip)).toBe('نقل مستأجر — سجل سابق')
  })
})

describe('yard vs customer POD safety', () => {
  it('hides final-delivery POD for yard movements and keeps it for customer', () => {
    expect(movementAllowsFinalCustomerPod(makeTrip({ destination_type: 'company_yard' }))).toBe(
      false
    )
    expect(movementAllowsFinalCustomerPod(makeTrip({ destination_type: 'external_yard' }))).toBe(
      false
    )
    expect(movementAllowsFinalCustomerPod(makeTrip({ destination_type: 'customer' }))).toBe(true)
    expect(isYardDestination(makeTrip({ destination_type: 'company_yard' }))).toBe(true)
  })
})

describe('AT_YARD continuation', () => {
  it('keeps at_yard distinct from customer delivery and sequences history', () => {
    expect(formatCurrentMovementSummary(makeTrip({ status: 'completed' }), 'at_yard')).toContain(
      'في الساحة'
    )
    const ordered = movementHistoryOrdered([
      makeTrip({ id: 2, sequence: 2, destination_type: 'customer' }),
      makeTrip({ id: 1, sequence: 1, destination_type: 'company_yard' }),
    ])
    expect(ordered.map((row) => row.sequence)).toEqual([1, 2])
  })

  it('uses nested pickup location.id when location_id is omitted', () => {
    const origin = resolveNextMovementOrigin(
      makeContainer({
        pickup: {
          city_id: 1,
          city: { id: 1, name_ar: 'جدة' },
          location: { id: 10, name: 'ميناء جدة' },
          uses_order_defaults: true,
        },
      })
    )
    expect(origin.kind).toBe('container_pickup')
    expect(origin.pickup_location_id).toBe(10)
  })

  it('uses the previous company yard as the next pickup instead of the original port', () => {
    const origin = resolveNextMovementOrigin(
      makeContainer({
        pickup: {
          city_id: 1,
          city: { id: 1, name_ar: 'جدة' },
          location_id: 10,
          location: { id: 10, name: 'ميناء جدة' },
          uses_order_defaults: true,
        },
      }),
      makeTrip({
        destination_type: 'company_yard',
        company_yard_id: 5,
        company_yard: { id: 5, name: 'ساحة ABC', city_id: 9 },
        pickup: {
          city_id: 1,
          city: { id: 1, name_ar: 'جدة' },
          location: { id: 10, name: 'ميناء جدة' },
        },
        delivery: { place_id: 41, city_id: 9, city: { id: 9, name_ar: 'الرياض' } },
      }),
      { progressStatus: 'at_yard' }
    )
    expect(origin.kind).toBe('company_yard')
    expect(origin.locked).toBe(true)
    expect(origin.label).toBe('ساحة ABC')
    expect(origin.label).not.toContain('ميناء جدة')
    expect(origin.pickup_city_id).toBe(9)
    expect(
      buildContainerMovementPayload({
        destination_type: 'customer',
        execution_type: 'internal',
        driver_id: 1,
        vehicle_id: 2,
        pickup_place_id: origin.pickup_place_id,
        pickup_location_id: origin.pickup_location_id,
        delivery_place_id: 2,
      }).pickup_place_id
    ).toBe(41)
  })

  it('uses the previous external yard as the next pickup', () => {
    const origin = resolveNextMovementOrigin(
      makeContainer({
        pickup: {
          city_id: 1,
          city: { id: 1, name_ar: 'جدة' },
          location: { id: 10, name: 'ميناء جدة' },
          uses_order_defaults: true,
        },
      }),
      makeTrip({
        destination_type: 'external_yard',
        external_yard: {
          name: 'ساحة XYZ',
          city_id: 12,
          address: 'Jeddah industrial',
          location_url: 'https://maps.example/yard',
        },
      }),
      { progressStatus: 'at_yard' }
    )
    expect(origin.kind).toBe('external_yard')
    expect(origin.label).toBe('ساحة XYZ')
    expect(origin.pickup_city_id).toBe(12)
    expect(origin.pickup_location_url).toBe('https://maps.example/yard')
  })

  it('does not default the next pickup to the original port while at yard', () => {
    const origin = resolveNextMovementOrigin(
      makeContainer({
        pickup: {
          city_id: 1,
          city: { id: 1, name_ar: 'جدة' },
          location: { id: 10, name: 'ميناء جدة' },
          uses_order_defaults: true,
        },
      }),
      null,
      { progressStatus: 'at_yard' }
    )
    expect(origin.locked).toBe(true)
    expect(origin.pickup_city_id).toBeNull()
    expect(origin.label).not.toContain('ميناء جدة')
  })
})

describe('dispatch destination toggle mapping', () => {
  it('maps yard toggle off to customer and on to the selected yard kind', () => {
    expect(resolveDestinationTypeFromYardToggle(false, 'company_yard')).toBe('customer')
    expect(resolveDestinationTypeFromYardToggle(true, 'company_yard')).toBe('company_yard')
    expect(resolveDestinationTypeFromYardToggle(true, 'external_yard')).toBe('external_yard')
  })

  it('omits leftover yard and carrier fields from the payload', () => {
    const customerPayload = buildContainerMovementPayload({
      destination_type: 'customer',
      execution_type: 'internal',
      driver_id: 1,
      vehicle_id: 2,
      company_yard_id: 99,
      external_yard_name: 'stale',
      carrier_id: 3,
      supplier_cost: 400,
    })
    expect(customerPayload).not.toHaveProperty('company_yard_id')
    expect(customerPayload).not.toHaveProperty('external_yard_name')
    expect(customerPayload).not.toHaveProperty('carrier_id')
    expect(customerPayload).not.toHaveProperty('supplier_cost')

    const internalPayload = buildContainerMovementPayload({
      destination_type: 'customer',
      execution_type: 'internal',
      driver_id: 8,
      vehicle_id: 9,
      pickup_place_id: 4,
      delivery_place_id: 6,
    })
    expect(internalPayload.pickup_place_id).toBe(4)
    expect(internalPayload.delivery_place_id).toBe(6)
  })
})

describe('movement history operational labels', () => {
  it('renders Port -> Yard then Yard -> Customer without supplier identity', () => {
    const first = makeTrip({
      sequence: 1,
      destination_type: 'company_yard',
      company_yard: { id: 5, name: 'ساحة ABC' },
      pickup: {
        city: { id: 1, name_ar: 'جدة' },
        location: { id: 10, name: 'ميناء جدة' },
      },
      execution_mode: 'external',
      execution_type: 'external_carrier',
      carrier: {
        id: 3,
        name_ar: 'ABC Transport',
        supplier_id: 9,
        supplier: { id: 9, name_ar: 'ABC Transport Supplier' },
      },
      supplier_cost: 900,
    })
    const second = makeTrip({
      id: 51,
      sequence: 2,
      destination_type: 'customer',
      pickup: {
        city: { id: 9, name_ar: 'الرياض' },
        location: { id: 55, name: 'ساحة ABC' },
      },
      delivery: { city: { id: 2, name_ar: 'مكة' } },
      execution_mode: 'internal',
      execution_type: 'company',
    })
    expect(formatMovementRoute(first)).toBe('جدة — ميناء جدة → ساحة ABC')
    expect(formatMovementRoute(second)).toBe('الرياض — ساحة ABC → مكة')
    const firstLine = formatMovementHistoryLine(first)
    expect(firstLine.execution).toContain('ABC Transport')
    expect(firstLine.execution).not.toContain('ABC Transport Supplier')
    expect(JSON.stringify(firstLine)).not.toMatch(/supplier_id/)
    const secondLine = formatMovementHistoryLine({
      ...second,
      status: 'in_transit',
      driver: { id: 8, name: 'أحمد', driver_code: 'D-8' },
      vehicle: { id: 9, vehicle_code: 'V-9', plate_number: 'ABC-123' },
    })
    expect(secondLine.execution).toContain('نقل داخلي')
    expect(secondLine.execution).toContain('أحمد')
    expect(secondLine.execution).toContain('ABC-123')
    expect(formatMovementHistoryLine({ ...first, status: 'completed' }).status).toBe(
      'مكتملة — الحاوية في الساحة'
    )
    expect(formatMovementHistoryLine({ ...first, status: 'completed' }).status).not.toContain(
      'تم التسليم'
    )
  })
})

describe('transition gate', () => {
  it('does not demand company fleet for an external movement', () => {
    const gate = canTransitionTrip(
      makeTrip({
        status: 'planned',
        execution_mode: 'external',
        execution_type: 'external_carrier',
        carrier_id: 4,
        carrier: { id: 4, name: 'ABC Transport' },
        is_assigned: true,
        containers_count: 1,
      }),
      true
    )
    expect(gate.allowed).toBe(true)
    expect(gate.next).toBe('heading_to_pickup')
    expect(gate.reason).toBeNull()
  })

  it('lets a yard movement complete without customer POD', () => {
    const gate = canTransitionTrip(
      makeTrip({
        status: 'at_yard',
        destination_type: 'company_yard',
        execution_mode: 'internal',
        driver_id: 1,
        vehicle_id: 2,
        is_assigned: true,
        containers_count: 1,
      }),
      true,
      { pod: null }
    )
    expect(gate.allowed).toBe(true)
    expect(gate.next).toBe('completed')
    expect(gate.reason).toBeNull()
  })

  it('still requires customer POD before completing a customer movement', () => {
    const gate = canTransitionTrip(
      makeTrip({
        status: 'delivered',
        destination_type: 'customer',
        execution_mode: 'internal',
        driver_id: 1,
        vehicle_id: 2,
        is_assigned: true,
        containers_count: 1,
      }),
      true,
      { pod: null }
    )
    expect(gate.allowed).toBe(false)
    expect(gate.next).toBe('completed')
  })
})

describe('container dispatch price helpers', () => {
  it('does not compare customer price against a contract floor', () => {
    expect(validateContainerDispatchPrice(1)).toBeNull()
    expect(validateContainerDispatchPrice(900)).toBeNull()
    expect(validateContainerDispatchPrice(1300)).toBeNull()
    expect(validateContainerDispatchPrice(null)).toBe('أدخل سعر النقل')
    expect(validateContainerDispatchPrice(0)).toBe('أدخل سعر النقل')
  })

  it('saves only when the entered customer price is new or changed', () => {
    expect(containerCustomerPriceNeedsSave(null, 1300)).toBe(true)
    expect(containerCustomerPriceNeedsSave(1600, 1600)).toBe(false)
    expect(containerCustomerPriceNeedsSave('1600.00', 1600)).toBe(false)
    expect(containerCustomerPriceNeedsSave(1600, 1300)).toBe(true)
  })
})
