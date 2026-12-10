import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { TransportTripExecutionSnapshot } from './TransportTripExecutionSnapshot'
import type { TransportTrip } from '../../types/transportTrip.type'

function makeTrip(overrides: Partial<TransportTrip> = {}): TransportTrip {
  return {
    id: 50,
    trip_number: 'TRP-1',
    transport_order_id: 10,
    status: 'in_transit',
    created_at: '',
    updated_at: '',
    ...overrides,
  }
}

describe('TransportTripExecutionSnapshot operational view', () => {
  beforeEach(() => {
    seedAuthUser({ permissions: ['prices.view'] })
  })

  it('shows carrier and supplier cost without supplier identity', () => {
    render(
      <TransportTripExecutionSnapshot
        trip={makeTrip({
          execution_mode: 'external',
          execution_type: 'external_carrier',
          supplier_cost: 900,
          currency_code: 'SAR',
          carrier: {
            id: 3,
            name_ar: 'ABC Transport',
            supplier_id: 9,
            supplier: { id: 9, name_ar: 'ABC Transport Supplier', code: 'SUP-9' },
          },
          pickup: { city: { id: 1, name_ar: 'جدة' }, location: { id: 10, name: 'ميناء جدة' } },
          delivery: { city: { id: 2, name_ar: 'مكة' } },
        })}
        seaContainer
      />
    )
    const snapshot = screen.getByTestId('trip-execution-snapshot')
    expect(snapshot).toHaveTextContent('شركة النقل')
    expect(snapshot).toHaveTextContent('ABC Transport')
    expect(snapshot).toHaveTextContent('تكلفة الناقل')
    expect(snapshot).toHaveTextContent('ناقل خارجي')
    expect(snapshot).not.toHaveTextContent('ABC Transport Supplier')
    expect(snapshot).not.toHaveTextContent('المورد المرتبط')
    expect(snapshot.textContent).not.toMatch(/supplier_id/i)
  })

  it('hides the carrier cost without prices.view', () => {
    seedAuthUser({ permissions: [] })
    render(
      <TransportTripExecutionSnapshot
        trip={makeTrip({ execution_type: 'external_carrier', supplier_cost: 900, currency_code: 'SAR' })}
        seaContainer
      />
    )
    expect(screen.getByTestId('trip-execution-snapshot')).not.toHaveTextContent('تكلفة الناقل')
  })

  it('renders a yard route instead of the original customer city as the destination', () => {
    render(
      <TransportTripExecutionSnapshot
        trip={makeTrip({
          destination_type: 'company_yard',
          company_yard: { id: 5, name: 'ساحة ABC' },
          pickup: { city: { id: 1, name_ar: 'جدة' }, location: { id: 10, name: 'ميناء جدة' } },
          delivery: { city: { id: 2, name_ar: 'مكة' } },
        })}
        seaContainer
      />
    )
    const snapshot = screen.getByTestId('trip-execution-snapshot')
    expect(snapshot).toHaveTextContent('جدة — ميناء جدة')
    expect(snapshot).toHaveTextContent('ساحة ABC')
    expect(snapshot).not.toHaveTextContent('مكة')
  })
})
