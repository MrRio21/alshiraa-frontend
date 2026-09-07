import { describe, expect, it } from 'vitest'
import { formatSearchContext, getSearchResultPath } from './searchRoutes'

describe('search routes', () => {
  it('maps known entities to existing detail routes', () => {
    expect(getSearchResultPath({ entity_type: 'shipment', id: 10 })).toBe('/shipments/10')
    expect(getSearchResultPath({ entity_type: 'client', id: 4 })).toBe('/clients/4')
    expect(getSearchResultPath({ entity_type: 'transport_order', id: 8 })).toBe(
      '/transport/orders/8'
    )
    expect(getSearchResultPath({ entity_type: 'trip', id: 3 })).toBe('/transport/trips/3')
    expect(getSearchResultPath({ entity_type: 'driver', id: 2 })).toBe('/transport/drivers/2')
    expect(getSearchResultPath({ entity_type: 'vehicle', id: 6 })).toBe('/transport/vehicles/6')
    expect(getSearchResultPath({ entity_type: 'invoice', id: 15 })).toBe('/finance/invoices/15')
  })

  it('does not invent routes for unknown entities', () => {
    expect(getSearchResultPath({ entity_type: 'unknown', id: 1 })).toBeNull()
  })

  it('formats shipment context for the result row', () => {
    expect(
      formatSearchContext({
        entity_type: 'shipment',
        id: 1,
        primary_label: 'HLCU',
        secondary_label: 'BL',
        context: {
          client_name: 'Client Name',
          current_stage: 'follow_up',
          bayan_number: '1234567890',
        },
      })
    ).toBe('Client Name · المتابعة · بيان 1234567890')
  })
})
