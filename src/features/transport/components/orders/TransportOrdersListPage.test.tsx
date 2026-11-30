import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { axiosInstance } from '@/lib/axios'
import { seedAuthUser } from '@/test/authFixtures'
import { transportOrderService } from '../../api/transportOrderService'
import type { TransportOrder } from '../../types/transportOrder.type'
import { TransportOrdersListPage } from './TransportOrdersListPage'

function makeOrder(overrides: Partial<TransportOrder> = {}): TransportOrder {
  return {
    id: 1,
    order_number: 'TO-0001',
    shipment_id: 7,
    shipment: { id: 7, transaction_number: 'TRX-7', bl_number: 'BL-7', shipment_mode: 'sea', cargo_form: 'container' },
    client: { id: 3, name_ar: 'عميل أ' },
    status: 'ready',
    priority: 0,
    containers_count: 3,
    pickup_city: { id: 1, name_ar: 'الدمام' },
    pickup: {
      city_id: 1,
      city: { id: 1, name_ar: 'الدمام' },
      location_id: 5,
      location: { id: 5, name: 'ميناء الملك عبدالعزيز', location_type: 0, location_code: 'PORT-DMM' },
    },
    delivery_city: { id: 2, name_ar: 'الرياض' },
    delivery: { city_id: 2, city: { id: 2, name_ar: 'الرياض' } },
    created_at: '2026-11-20T10:00:00Z',
    updated_at: '',
    ...overrides,
  } as TransportOrder
}

const META = { current_page: 1, last_page: 1, per_page: 10, total: 2, from: 1, to: 2 }

// isolate: false — spy on the service instead of mocking modules.
function renderPage(orders: TransportOrder[], permissions = ['transport-orders.index', 'transport-orders.update', 'transport-work-queue.show']) {
  seedAuthUser({ roles: ['transport'], permissions })
  const getAll = vi
    .spyOn(transportOrderService, 'getAll')
    .mockResolvedValue({ data: orders, meta: META, links: {} } as never)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <TransportOrdersListPage />
      </MemoryRouter>
    </QueryClientProvider>
  )
  return getAll
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('TransportOrdersListPage', () => {
  it('shows the port name in the route and the container count without extra requests', async () => {
    const extra = vi.spyOn(axiosInstance, 'get')
    renderPage([makeOrder()])
    const table = await screen.findByTestId('orders-table')
    await within(table).findAllByTestId('order-row-action')

    expect(within(table).getByTestId('order-route')).toHaveTextContent('ميناء الملك عبدالعزيز')
    expect(within(table).getByTestId('order-route')).toHaveTextContent('الرياض')
    expect(within(table).getByTestId('order-containers-count')).toHaveTextContent('3 حاويات')
    // The list is the only request: no per-row work-queue / shipment lookups.
    expect(extra.mock.calls.filter(([url]) => String(url).includes('work-queue') || String(url).includes('/shipments/'))).toHaveLength(0)
  })

  it('shows the order number in its own column and the raised priority by the transaction', async () => {
    renderPage([makeOrder({ priority: 2 }), makeOrder({ id: 2, order_number: 'TO-0002', priority: 0 })])
    const table = await screen.findByTestId('orders-table')
    await within(table).findAllByTestId('order-row-action')
    const rows = within(table).getAllByRole('row').slice(1)

    expect(rows[0]).toHaveTextContent('TRX-7')
    expect(within(rows[0]).getByTestId('order-number-cell')).toHaveTextContent('TO-0001')
    expect(within(rows[0]).getByTestId('order-number-cell')).not.toHaveTextContent('TRX-7')
    expect(within(table).getByRole('columnheader', { name: /رقم الأمر/ })).toBeInTheDocument()
    expect(within(rows[0]).getByTestId('order-priority-badge')).toHaveTextContent('عاجل')
    expect(within(rows[1]).queryByTestId('order-priority-badge')).not.toBeInTheDocument()
  })

  it('uses a quiet navy action on rows instead of the red primary button', async () => {
    renderPage([makeOrder()])
    const table = await screen.findByTestId('orders-table')
    await within(table).findAllByTestId('order-row-action')
    const action = within(table).getByTestId('order-row-action')
    expect(action).toHaveTextContent('فتح التشغيل')
    expect(action.className).not.toContain('btn-primary')
  })

  it('filters by priority and sorts from the column header', async () => {
    const user = userEvent.setup()
    const getAll = renderPage([makeOrder()])
    await within(await screen.findByTestId('orders-table')).findAllByTestId('order-row-action')

    await user.selectOptions(screen.getByTestId('orders-priority-filter'), '2')
    await waitFor(() => expect(getAll).toHaveBeenLastCalledWith(expect.objectContaining({ priority: 2 })))

    await user.click(screen.getByTestId('orders-sort-status'))
    await waitFor(() =>
      expect(getAll).toHaveBeenLastCalledWith(expect.objectContaining({ sort_by: 'status', sort_dir: 'desc' }))
    )
    await user.click(screen.getByTestId('orders-sort-status'))
    await waitFor(() =>
      expect(getAll).toHaveBeenLastCalledWith(expect.objectContaining({ sort_by: 'status', sort_dir: 'asc' }))
    )
  })

  it('offers distinct menu items, without a duplicate details link', async () => {
    const user = userEvent.setup()
    renderPage([makeOrder()])
    const table = await screen.findByTestId('orders-table')
    await within(table).findAllByTestId('order-row-action')
    await user.click(within(table).getByRole('button', { name: 'إجراءات إضافية' }))

    const menu = screen.getByRole('menu')
    expect(within(menu).getByText('تفاصيل أمر النقل')).toBeInTheDocument()
    expect(within(menu).getByText('تعديل بيانات النقل')).toBeInTheDocument()
    expect(within(menu).getByText('بيانات الشحنة والمرفقات')).toBeInTheDocument()
    expect(within(menu).queryByText('عرض الرحلات')).not.toBeInTheDocument()
  })
})
