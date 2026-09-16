import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { ContainerPodCell } from './ContainerPodCell'
import type { TransportTrip } from '../../types/transportTrip.type'
import type { TransportPod } from '../../types/transportPod.type'

vi.mock('../../hooks/useTransportPod', () => ({
  useDownloadPodPdf: () => ({ mutate: vi.fn(), isPending: false }),
}))

function renderCell(trip: TransportTrip, pod: TransportPod | null = null) {
  seedAuthUser({
    permissions: ['transport-pod.show', 'transport-pod.update', 'transport-pod.download'],
  })
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <ContainerPodCell orderId={10} trip={trip} pod={pod} onOpen={() => undefined} />
    </QueryClientProvider>
  )
}

describe('ContainerPodCell yard safety', () => {
  it('hides the final-delivery POD action for a yard movement', () => {
    const { container } = renderCell({
      id: 1,
      trip_number: 'TRP-Y',
      transport_order_id: 10,
      status: 'completed',
      destination_type: 'company_yard',
      created_at: '',
      updated_at: '',
    })
    expect(screen.queryByText('إثبات التسليم')).not.toBeInTheDocument()
    expect(screen.queryByText('تم التسليم')).not.toBeInTheDocument()
    expect(container.textContent).not.toContain('إثبات التسليم')
  })

  it('keeps existing POD behavior for a customer movement', () => {
    renderCell({
      id: 2,
      trip_number: 'TRP-C',
      transport_order_id: 10,
      status: 'delivered',
      destination_type: 'customer',
      created_at: '',
      updated_at: '',
    })
    expect(screen.getByText('إثبات التسليم')).toBeInTheDocument()
  })
})
