import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { HandShipmentToAccountsButton } from './HandShipmentToAccountsButton'

const { readiness } = vi.hoisted(() => ({
  readiness: { current: { ready: true, missing_requirements: [] as string[] } },
}))

vi.mock('@/features/transport/hooks/useShipments', () => ({
  useShipment: () => ({ data: { id: 2, current_stage: 'transport' } }),
}))
vi.mock('@/features/transport/hooks/useTransportTrips', () => ({
  useTransportTrips: () => ({
    data: { data: [{ id: 1, status: 'completed' }] },
    isFetched: true,
    isError: false,
  }),
}))
vi.mock('@/features/transport/hooks/useTransportOrders', () => ({
  useTransportOrderBillingReadiness: () => ({ data: readiness.current }),
}))

function renderButton() {
  seedAuthUser({
    permissions: ['transport-trips.index', 'transport-orders.billing-readiness', 'shipment-stages.transfer'],
  })
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <HandShipmentToAccountsButton shipmentId={2} orderId={2} currentStage="transport" />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('HandShipmentToAccountsButton', () => {
  it('stays enabled when the order is ready', () => {
    readiness.current = { ready: true, missing_requirements: [] }
    renderButton()
    expect(screen.getByRole('button', { name: 'تسليم للحسابات' })).toBeEnabled()
    expect(screen.queryByTestId('handoff-missing')).not.toBeInTheDocument()
  })

  it('is disabled with the reason and a link to the empties page while proofs are missing', () => {
    readiness.current = { ready: false, missing_requirements: ['empty_return_proof_missing'] }
    renderButton()
    expect(screen.getByRole('button', { name: 'تسليم للحسابات' })).toBeDisabled()
    expect(screen.getByTestId('handoff-missing')).toHaveTextContent('يوجد فوارغ أُرجعت بدون إثبات إرجاع')
    expect(screen.getByRole('link', { name: 'صفحة الفوارغ' })).toHaveAttribute('href', '/transport/empty-returns')
  })
})
