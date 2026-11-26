import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import type { TransportWorkQueueItem } from '../../types/transportWorkQueue.type'
import { StartTransportOrderDialog } from './StartTransportOrderDialog'

const queueCalls: Array<{ params: unknown; enabled: boolean }> = []
let queueItems: TransportWorkQueueItem[] = []

vi.mock('../../hooks/useTransportWorkQueue', () => ({
  useTransportWorkQueue: (params: unknown, enabled: boolean) => {
    queueCalls.push({ params, enabled })
    return { data: { data: queueItems }, isLoading: false, isFetching: false, isError: false }
  },
}))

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
  return render(
    <MemoryRouter initialEntries={['/transport/orders']}>
      <Routes>
        <Route path="/transport/orders" element={<StartTransportOrderDialog open={open} onOpenChange={() => undefined} />} />
        <Route path="/transport/work-queue/:id/create-order" element={<p>create-order-page</p>} />
      </Routes>
    </MemoryRouter>
  )
}

describe('StartTransportOrderDialog', () => {
  beforeEach(() => {
    queueCalls.length = 0
    queueItems = [shipment(7, 'GST0007'), shipment(8, 'GST0008')]
    seedAuthUser({ permissions: ['transport-orders.store', 'transport-shipments.store'] })
  })

  it('asks only for shipments without an order and shows them', () => {
    renderDialog()
    expect(queueCalls.at(-1)).toMatchObject({ params: { without_order: true }, enabled: true })
    expect(screen.getByText('GST0007')).toBeInTheDocument()
    expect(screen.getAllByText('عميل تجريبي')).toHaveLength(2)
    expect(screen.getByText('تسجيل شحنة جديدة')).toBeInTheDocument()
  })

  it('does not fetch while closed', () => {
    renderDialog(false)
    expect(queueCalls.every((call) => call.enabled === false)).toBe(true)
  })

  it('goes straight to the create-order page of the chosen shipment', () => {
    renderDialog()
    fireEvent.click(screen.getByText('GST0008'))
    expect(screen.getByText('create-order-page')).toBeInTheDocument()
  })

  it('supports keyboard selection', () => {
    renderDialog()
    const input = screen.getByLabelText('بحث عن شحنة')
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(screen.getByText('create-order-page')).toBeInTheDocument()
  })

  it('explains when every shipment already has an order', () => {
    queueItems = []
    renderDialog()
    expect(screen.getByText('كل الشحنات لها أوامر نقل')).toBeInTheDocument()
  })
})
