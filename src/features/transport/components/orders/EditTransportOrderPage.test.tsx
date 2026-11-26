import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { transportOrderKeys, transportWorkQueueKeys } from '@/lib/query-keys'
import { transportOrderService } from '../../api/transportOrderService'
import type { TransportOrder } from '../../types/transportOrder.type'
import type { TransportWorkQueueItem } from '../../types/transportWorkQueue.type'
import { EditTransportOrderPage } from './EditTransportOrderPage'

function makeOrder(overrides: Partial<TransportOrder> = {}): TransportOrder {
  return {
    id: 20,
    order_number: 'TO-20',
    shipment_id: 7,
    status: 'ready',
    priority: 0,
    pickup_city_id: 1,
    delivery_city_id: 2,
    pickup_city: { id: 1, name_ar: 'الدمام' },
    delivery_city: { id: 2, name_ar: 'الرياض' },
    receiver_name: 'Ali',
    created_at: '',
    updated_at: '',
    ...overrides,
  } as TransportOrder
}

const item = {
  shipment_id: 7,
  transaction_number: 'TRX-7',
  bl_number: 'BL-77',
  port_of_entry_id: 9,
  port_of_entry: { id: 9, name_ar: 'ميناء الدمام' },
  transport_status: 'working',
  cargo: { is_container_cargo: true, containers_count: 1, containers: [{ id: 11, container_number: 'ABCU1111111' }] },
  delivery: {
    pickup_place_type: 'port',
    delivery_city_id: 2,
    delivery_city: { id: 2, name_ar: 'الرياض' },
  },
  readiness: { has_storage_fees: false },
  was_transferred_with_override: false,
  override_missing_requirements: [],
} as unknown as TransportWorkQueueItem

// isolate: false — seed the query cache and spy on the service.
function renderPage(order: TransportOrder) {
  seedAuthUser({ roles: ['transport'], permissions: ['transport-orders.update', 'transport-work-queue.show'] })
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity }, mutations: { retry: false } },
  })
  client.setQueryData(transportOrderKeys.detail(order.id), order)
  client.setQueryData(transportWorkQueueKeys.detail(7), item)
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/transport/orders/${order.id}/edit`]}>
        <Routes>
          <Route path="/transport/orders/:id/edit" element={<EditTransportOrderPage />} />
          <Route path="*" element={<p>back page</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('EditTransportOrderPage', () => {
  it('shows the shipment data and its registered route next to the form', () => {
    renderPage(makeOrder())
    expect(screen.getByTestId('create-order-shipment-data')).toHaveTextContent('BL-77')
    expect(screen.getByTestId('edit-order-shipment-route')).toHaveTextContent('ميناء الدمام')
    expect(screen.getByTestId('edit-order-shipment-route')).toHaveTextContent('الرياض')
    expect(screen.getByTestId('create-order-containers')).toHaveTextContent('ABCU1111111')
  })

  it('saves a changed priority with the planning defaults while the order is ready', async () => {
    const update = vi
      .spyOn(transportOrderService, 'update')
      .mockResolvedValue(makeOrder({ priority: 2 }))
    const user = userEvent.setup()
    renderPage(makeOrder())

    await user.click(screen.getByRole('radio', { name: 'عاجل' }))
    await user.click(screen.getByTestId('edit-order-submit'))

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(update.mock.calls[0][0]).toBe(20)
    expect(update.mock.calls[0][1]).toMatchObject({ pickup_city_id: 1, delivery_city_id: 2, priority: 2 })
    expect(await screen.findByText('back page')).toBeInTheDocument()
  })

  it('shows the priority read-only once the order is in progress', () => {
    renderPage(makeOrder({ status: 'in_progress', priority: 1 }))
    expect(screen.queryByRole('radio', { name: 'عاجل' })).not.toBeInTheDocument()
    expect(screen.getByTestId('edit-order-priority-readonly')).toHaveTextContent('مرتفع')
  })
})
