import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { ShipmentActivityTimeline } from './ShipmentActivityTimeline'
import type { ShipmentActivityLog } from '../../types/activity.type'

vi.mock('../../hooks/useShipmentActivity', () => ({
  useCanViewShipmentActivity: () => true,
  useShipmentActivity: () => ({
    data: {
      pages: [
        {
          data: [
            {
              id: 1,
              shipment_id: 11,
              event_type: 'shipment_created',
              field: null,
              old_value: null,
              new_value: null,
              actor_id: 4,
              actor: { id: 4, name: 'موظف' },
              metadata: null,
              created_at: '2026-09-22T14:00:00.000000Z',
            },
            {
              id: 2,
              shipment_id: 11,
              event_type: 'shipment_status_changed',
              field: null,
              old_value: null,
              new_value: null,
              actor_id: 4,
              actor: { id: 4, name: 'موظف' },
              metadata: null,
              created_at: '2026-09-22T22:30:00Z',
            },
          ] satisfies ShipmentActivityLog[],
        },
      ],
    },
    isLoading: false,
    isError: false,
    error: null,
    fetchNextPage: vi.fn(),
    hasNextPage: false,
    isFetchingNextPage: false,
  }),
}))

vi.mock('@/features/cities/hooks/useCities', () => ({
  useCities: () => ({ data: { data: [] } }),
}))

describe('ShipmentActivityTimeline Saudi timestamps', () => {
  beforeEach(() => {
    seedAuthUser({ roles: ['employee'], permissions: ['shipment-activity.index'] })
  })

  it('displays Asia/Riyadh date and time for activity events', () => {
    render(<ShipmentActivityTimeline shipmentId={11} />)
    expect(screen.getByText(/التاريخ: 22 سبتمبر/)).toBeInTheDocument()
    expect(screen.getByText(/الوقت: 17:00/)).toBeInTheDocument()
    expect(screen.getByText(/التاريخ: 23 سبتمبر/)).toBeInTheDocument()
    expect(screen.getByText(/الوقت: 01:30/)).toBeInTheDocument()
  })
})
