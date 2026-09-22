import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { RepresentativeDeliveryOrderForm } from './RepresentativeDeliveryOrderForm'
import type { Shipment } from '../../types/shipment.type'

vi.mock('../../hooks/useFollowUp', () => ({
  useFollowUpDeliveryOrder: () => ({
    data: {
      id: 1,
      shipment_id: 11,
      status: 'linked',
      delivery_order_number: 'DO-1',
      agent_id: null,
      issued_at: null,
      expires_at: null,
      linked_at: '2026-09-20T00:00:00.000Z',
      linked_by: 1,
      notes: null,
      container_return_date: '2026-10-10',
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}))

vi.mock('../../hooks/useFollowUpMutations', async () => {
  const actual = await vi.importActual<typeof import('../../hooks/useFollowUpMutations')>(
    '../../hooks/useFollowUpMutations'
  )
  return {
    ...actual,
    useFollowUpUpdateDeliveryOrder: () => ({ mutate: vi.fn(), isPending: false }),
  }
})

vi.mock('@/features/agents/components/AgentSelect', () => ({
  AgentSelect: () => <div>agent-select</div>,
}))

const shipment = {
  id: 11,
  transaction_number: 'TX-1',
  current_stage: 'follow_up',
} as Shipment

describe('representative initial return date', () => {
  beforeEach(() => {
    seedAuthUser({ roles: ['employee'], permissions: ['agents.index'] })
  })

  it('exposes آخر موعد لرجوع الحاويات on the DO form', () => {
    render(
      <RepresentativeDeliveryOrderForm shipment={shipment} canWrite stepState="current" hasInvoice />
    )
    expect(screen.getByLabelText('آخر موعد لرجوع الحاويات')).toBeInTheDocument()
    expect(screen.getByDisplayValue('2026-10-10')).toBeInTheDocument()
  })
})
