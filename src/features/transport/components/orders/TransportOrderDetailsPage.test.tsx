import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { TransportOrderDetailsPage } from './TransportOrderDetailsPage'
import type { TransportOrder } from '../../types/transportOrder.type'

const { order } = vi.hoisted(() => {
  const order: TransportOrder = {
    id: 12,
    order_number: 'TO-20260916-LM34DC',
    status: 'ready',
    status_label: 'جاهز',
    creation_source: 'shipment_queue',
    shipment_id: 8,
    shipment: {
      id: 8,
      transaction_number: 'CLC8014',
      shipment_mode: 'sea',
      cargo_form: 'container',
    },
    client: { id: 1, name_ar: 'التريس' },
    pickup_city: { id: 1, name_ar: 'جدة' },
    delivery_city: { id: 1, name_ar: 'جدة' },
    cargo_category: 'mixed_containers',
    trips_count: 0,
    containers: [
      {
        id: 1,
        transport_order_id: 12,
        shipment_container_id: 101,
        container_number: 'MSCU123',
        created_at: '2026-09-16T10:51:00Z',
        updated_at: '2026-09-16T10:54:00Z',
      },
      {
        id: 2,
        transport_order_id: 12,
        shipment_container_id: 102,
        container_number: 'MSCU456',
        created_at: '2026-09-16T10:51:00Z',
        updated_at: '2026-09-16T10:54:00Z',
      },
    ],
    currency_code: 'SAR',
    created_at: '2026-09-16T10:51:00Z',
    updated_at: '2026-09-16T10:54:00Z',
  }
  return { order }
})

vi.mock('../../hooks/useTransportOrders', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../hooks/useTransportOrders')>()
  return {
    ...actual,
    useTransportOrder: () => ({ data: order, isLoading: false, isError: false }),
    useTransportOrderBillingReadiness: () => ({
      data: {
        ready: false,
        missing_requirements: ['customer_price_missing', 'containers_incomplete'],
      },
      isLoading: false,
      error: null,
    }),
    useTransportOrderContainerProgress: () => ({
      data: {
        summary: {
          total_containers: 2,
          unplanned: 2,
          planned: 0,
          assigned: 0,
          moving: 0,
          at_yard: 0,
          delivered: 0,
          completed: 0,
        },
      },
    }),
    useTransportOrderContainers: () => ({ data: order.containers, isLoading: false }),
    useTransportOrderCostSummary: () => ({
      data: { carrier_cost: null, approved_expenses_total: 0, currency_code: 'SAR' },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      isFetching: false,
    }),
  }
})

vi.mock('../../hooks/useTransportTrips', () => ({
  useTransportTrips: () => ({ data: { data: [] }, isLoading: false, isError: false }),
}))

vi.mock('@/features/transport/hooks/useShipments', () => ({
  useShipment: () => ({
    data: {
      id: 8,
      transaction_number: 'CLC8014',
      shipment_mode: 'sea',
      cargo_form: 'container',
      client_id: 1,
    },
  }),
}))

function renderPage(extraPermissions: string[] = []) {
  seedAuthUser({
    permissions: [
      ...extraPermissions,
      'shipments.show',
      'transport-orders.show',
      'transport-orders.update',
      'transport-orders.cancel',
      'transport-orders.billing-readiness',
      'transport-orders.cost-summary',
      'transport-order-containers.index',
      'transport-order-container-progress.show',
      'transport-trips.index',
      'transport-expenses.index',
    ],
  })
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/ar/transport/orders/12']}>
        <Routes>
          <Route path="/:lang/transport/orders/:id" element={<TransportOrderDetailsPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('TransportOrderDetailsPage', () => {
  it('shows the stage bar and next step, and sends sea cargo to the containers screen', async () => {
    const user = userEvent.setup()
    renderPage()

    expect(screen.getByRole('heading', { name: 'CLC8014' })).toBeInTheDocument()
    expect(screen.getByText('تفاصيل الأمر')).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'مراحل أمر النقل' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'الخطوة التالية' })).toBeInTheDocument()
    for (const link of screen.getAllByRole('link', { name: /تشغيل الحاويات/ })) {
      expect(link).toHaveAttribute('href', '/ar/transport/orders/12/workspace')
    }
    expect(screen.queryByText('العودة إلى قائمة العمل')).not.toBeInTheDocument()

    // Opens on the operational tab: containers for sea cargo.
    expect(screen.getByRole('tab', { name: /الحاويات/ })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('columnheader', { name: 'رقم الحاوية' })).toBeInTheDocument()

    // Billing readiness lives with costs; its actions jump back to the work tab.
    await user.click(screen.getByRole('tab', { name: 'التكاليف والفوترة' }))
    expect(screen.getByText('غير جاهز للفوترة')).toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { name: 'عرض الحاويات' })[0])
    expect(screen.getByRole('columnheader', { name: 'رقم الحاوية' })).toBeInTheDocument()
  })

  it('lists trip expenses on the financial costs tab', async () => {
    const user = userEvent.setup()
    renderPage(['prices.view'])
    await user.click(screen.getByRole('tab', { name: 'التكاليف والفوترة' }))
    expect(screen.getByText('ملخص تكلفة النقل')).toBeInTheDocument()
    expect(screen.getByTestId('order-finance-expenses')).toHaveTextContent('مصروفات الرحلات')
  })

  it('hides the cost summary without prices.view', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(screen.getByRole('tab', { name: 'التكاليف والفوترة' }))
    expect(screen.queryByText('ملخص تكلفة النقل')).not.toBeInTheDocument()
    expect(screen.queryByTestId('order-finance-expenses')).not.toBeInTheDocument()
  })
})
