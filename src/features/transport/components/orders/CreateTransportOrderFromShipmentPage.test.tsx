import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { shipmentKeys, transportWorkQueueKeys } from '@/lib/query-keys'
import type { ShipmentDocument } from '@/features/shipments/types/clearanceWorkflow.type'
import { transportOrderService } from '../../api/transportOrderService'
import type { TransportWorkQueueItem } from '../../types/transportWorkQueue.type'
import type { TransportOrder } from '../../types/transportOrder.type'
import { CreateTransportOrderFromShipmentPage } from './CreateTransportOrderFromShipmentPage'

function makeItem(overrides: Partial<TransportWorkQueueItem> = {}): TransportWorkQueueItem {
  return {
    shipment_id: 7,
    transaction_number: 'TRX-7',
    operation_type: 'import',
    shipment_mode: 'sea',
    cargo_form: 'container',
    port_of_entry_id: null,
    port_of_entry: null,
    transport_status: 'new',
    cargo: { is_container_cargo: true, containers_count: 1, containers: [] },
    delivery: {
      pickup_place_type: 'yard',
      pickup_yard_id: 3,
      pickup_yard: { id: 3, name_ar: 'ساحة الشمال' },
      pickup_city_id: 1,
      pickup_city: { id: 1, name_ar: 'الدمام' },
      delivery_city_id: 2,
      delivery_city: { id: 2, name_ar: 'الرياض' },
      recipient_name: 'Ali',
    },
    readiness: { has_storage_fees: false },
    was_transferred_with_override: false,
    override_missing_requirements: [],
    ...overrides,
  } as TransportWorkQueueItem
}

// The suite runs with isolate: false — seed the query cache and spy on the
// service rather than mocking modules.
function renderPage(item: TransportWorkQueueItem, documents?: ShipmentDocument[]) {
  seedAuthUser({
    roles: ['transport'],
    permissions: ['transport-orders.store', 'transport-carriers.index', ...(documents ? ['documents.index', 'documents.show'] : [])],
  })
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity }, mutations: { retry: false } },
  })
  client.setQueryData(transportWorkQueueKeys.detail(item.shipment_id), item)
  if (documents) client.setQueryData(shipmentKeys.documents(item.shipment_id), { data: documents })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/transport/work-queue/${item.shipment_id}/create-order`]}>
        <Routes>
          <Route path="/transport/work-queue/:shipmentId/create-order" element={<CreateTransportOrderFromShipmentPage />} />
          <Route path="*" element={<p>next page</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('CreateTransportOrderFromShipmentPage', () => {
  it('shows the intake yard as the pickup and sends only the priority for sea containers', async () => {
    const create = vi
      .spyOn(transportOrderService, 'createFromShipment')
      .mockResolvedValue({ id: 50, shipment_id: 7 } as TransportOrder)
    const user = userEvent.setup()
    renderPage(makeItem())

    expect(screen.getByTestId('order-pickup')).toHaveTextContent('ساحة الشمال')
    expect(screen.getByTestId('order-delivery')).toHaveTextContent('الرياض')
    expect(screen.queryByText('نوع التنفيذ')).not.toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: 'عاجل' }))
    await user.click(screen.getByTestId('create-order-submit'))

    await waitFor(() => expect(create).toHaveBeenCalledTimes(1))
    expect(create.mock.calls[0][0]).toEqual({ shipment_id: 7, priority: 2 })
    expect(await screen.findByText('next page')).toBeInTheDocument()
  })

  it('keeps the port as the pickup and the entered city as the delivery on export', () => {
    renderPage(
      makeItem({
        operation_type: 'export',
        port_of_entry_id: 9,
        port_of_entry: { id: 9, name_ar: 'ميناء الملك عبدالعزيز' },
        delivery: {
          pickup_place_type: 'port',
          pickup_city_id: 1,
          pickup_city: { id: 1, name_ar: 'الدمام' },
          delivery_city_id: 2,
          delivery_city: { id: 2, name_ar: 'الرياض' },
        },
      })
    )
    expect(screen.getByTestId('order-pickup')).toHaveTextContent('ميناء الملك عبدالعزيز')
    expect(screen.getByTestId('order-delivery')).toHaveTextContent('الرياض')
  })

  it('asks for the execution type on non-container cargo and requires a carrier when external', async () => {
    const create = vi
      .spyOn(transportOrderService, 'createFromShipment')
      .mockResolvedValue({ id: 51, shipment_id: 7 } as TransportOrder)
    const user = userEvent.setup()
    renderPage(makeItem({ cargo_form: 'bulk' }))

    expect(screen.getByText('نوع التنفيذ')).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'ناقل خارجي' }))
    expect(screen.getByTestId('create-order-submit')).toBeDisabled()
    await user.click(screen.getByRole('radio', { name: 'أسطول الشركة' }))
    await user.click(screen.getByTestId('create-order-submit'))
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1))
    expect(create.mock.calls[0][0]).toEqual({
      shipment_id: 7,
      priority: 0,
      execution_type: 'company',
      carrier_id: undefined,
    })
  })

  it('lists containers that have their own pickup or delivery', () => {
    renderPage(
      makeItem({
        cargo: {
          is_container_cargo: true,
          containers_count: 2,
          containers: [
            { id: 1, container_number: 'ABCU1111111', uses_shipment_pickup: true, uses_shipment_delivery: true },
            {
              id: 2,
              container_number: 'MSCU2222222',
              uses_shipment_pickup: true,
              uses_shipment_delivery: false,
              delivery_city: { id: 4, name_ar: 'جدة' },
            },
          ],
        },
      })
    )
    expect(screen.getByTestId('create-order-containers')).toHaveTextContent('ABCU1111111')
    expect(screen.getByTestId('create-order-container-places-2')).toHaveTextContent('جدة')
    expect(screen.getByTestId('create-order-container-places-1')).toHaveTextContent('مثل الشحنة')
  })

  it('shows the registered shipment data, the port by name and every file', () => {
    const file = (id: number, containerId: number | null, title: string) =>
      ({
        id,
        shipment_id: 7,
        shipment_container_id: containerId,
        document_type_id: id,
        document_type: { id, code: 'other_attachment', name_ar: 'مرفق آخر', name_en: 'Other' },
        title,
        file_path: 'x',
        file_url: null,
        original_name: `${title}.pdf`,
        mime_type: 'application/pdf',
        file_size: 1,
        is_client_visible: false,
        uploaded_by: 1,
        created_at: '',
        updated_at: '',
      }) as ShipmentDocument
    renderPage(
      makeItem({
        bl_number: 'BL-123',
        bayan_number: 'BY-9',
        port_of_entry_id: 9,
        port_of_entry: { id: 9, name_ar: 'ميناء الدمام' },
        shipping_line: { id: 4, name_ar: 'MSC' },
        delivery: {
          pickup_place_type: 'port',
          pickup_city_id: 1,
          pickup_city: { id: 1, name_ar: 'الدمام' },
          delivery_city_id: 2,
          delivery_city: { id: 2, name_ar: 'الرياض' },
        },
        cargo: {
          is_container_cargo: true,
          containers_count: 1,
          containers: [{ id: 11, container_number: 'ABCU1111111' }],
        },
      }),
      [file(1, null, 'إذن التسليم'), file(2, 11, 'صورة الحاوية')]
    )

    expect(screen.getByTestId('order-pickup')).toHaveTextContent('ميناء الدمام')
    const data = screen.getByTestId('create-order-shipment-data')
    expect(data).toHaveTextContent('BL-123')
    expect(data).toHaveTextContent('BY-9')
    expect(data).toHaveTextContent('ميناء الدمام')
    expect(data).toHaveTextContent('MSC')
    expect(screen.getByTestId('create-order-files')).toHaveTextContent('إذن التسليم')
    expect(screen.getByTestId('create-order-container-files-11')).toHaveTextContent('صورة الحاوية')
  })
})
