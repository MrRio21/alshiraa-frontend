import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { transportWorkQueueService } from '../../api/transportWorkQueueService'
import type { TransportWorkQueueItem } from '../../types/transportWorkQueue.type'
import { StartTransportOrderDialog } from './StartTransportOrderDialog'

let queueItems: TransportWorkQueueItem[] = []

// The suite runs with isolate: false, so vi.mock of the hook breaks once
// another file has loaded the real module — spy on the service instead.
function spyQueue() {
  return vi.spyOn(transportWorkQueueService, 'getAll').mockImplementation(async () => ({
    data: queueItems,
    meta: { current_page: 1, last_page: 1, per_page: 20, total: queueItems.length, from: 1, to: queueItems.length },
    links: {},
  }) as never)
}

function shipment(id: number, number: string): TransportWorkQueueItem {
  return {
    shipment_id: id,
    transaction_number: number,
    client: { id: 1, name_ar: 'عميل تجريبي' },
    bl_number: `BL-${id}`,
    cargo_form: 'container',
    transport_status: 'new',
    cargo: { is_container_cargo: true, containers_count: 2 },
    delivery: { pickup_city: { id: 1, name_ar: 'جدة' }, delivery_city: { id: 2, name_ar: 'الرياض' } },
    readiness: { has_storage_fees: false },
    was_transferred_with_override: false,
    override_missing_requirements: [],
  }
}

function renderDialog(open = true) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
    <MemoryRouter initialEntries={['/transport/orders']}>
      <Routes>
        <Route path="/transport/orders" element={<StartTransportOrderDialog open={open} onOpenChange={() => undefined} />} />
        <Route path="/transport/work-queue/:id/create-order" element={<p>create-order-page</p>} />
      </Routes>
    </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('StartTransportOrderDialog', () => {
  let getAll: ReturnType<typeof spyQueue>

  beforeEach(() => {
    queueItems = [shipment(7, 'GST0007'), shipment(8, 'GST0008')]
    seedAuthUser({ permissions: ['transport-orders.store', 'transport-shipments.store'] })
    getAll = spyQueue()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('asks only for shipments without an order and shows them', async () => {
    renderDialog()
    expect(await screen.findByText('GST0007')).toBeInTheDocument()
    expect(getAll).toHaveBeenLastCalledWith(expect.objectContaining({ without_order: true }))
    expect(screen.getAllByText('عميل تجريبي')).toHaveLength(2)
    expect(screen.getByText('تسجيل شحنة جديدة')).toBeInTheDocument()
  })

  it('does not fetch while closed', async () => {
    renderDialog(false)
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(getAll).not.toHaveBeenCalled()
  })

  it('goes straight to the create-order page of the chosen shipment', async () => {
    renderDialog()
    fireEvent.click(await screen.findByText('GST0008'))
    expect(screen.getByText('create-order-page')).toBeInTheDocument()
  })

  it('supports keyboard selection', async () => {
    renderDialog()
    await screen.findByText('GST0007')
    const input = screen.getByLabelText('بحث عن شحنة')
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(screen.getByText('create-order-page')).toBeInTheDocument()
  })

  it('explains when every shipment already has an order', async () => {
    queueItems = []
    renderDialog()
    await waitFor(() => expect(getAll).toHaveBeenCalled())
    expect(await screen.findByText('كل الشحنات لها أوامر نقل')).toBeInTheDocument()
  })
})
