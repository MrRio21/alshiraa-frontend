import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { ContainerDispatchPage } from './ContainerDispatchPage'
import type { TransportCarrier } from '../../types/transportCarrier.types'
import type { TransportOrder, TransportOrderContainer } from '../../types/transportOrder.type'
import type { TransportTrip } from '../../types/transportTrip.type'

const {
  savePrice,
  createMovement,
  navigateMock,
  containerState,
  previousMovementState,
  progressStatusState,
} = vi.hoisted(() => ({
  savePrice: vi.fn(),
  createMovement: vi.fn(),
  navigateMock: vi.fn(),
  containerState: {
    current: null as TransportOrderContainer | null,
  },
  previousMovementState: {
    current: null as TransportTrip | null,
  },
  progressStatusState: {
    current: 'unplanned' as string,
  },
}))

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return {
    ...actual,
    useNavigate: () => navigateMock,
  }
})

vi.mock('../shared/TransportDriverSelect', () => ({
  TransportDriverSelect: ({ onChange }: { onChange: (id: number | null) => void }) => (
    <button type="button" onClick={() => onChange(11)}>
      mock-driver
    </button>
  ),
}))

vi.mock('../shared/TransportVehicleSelect', () => ({
  TransportVehicleSelect: ({ onChange }: { onChange: (id: number | null) => void }) => (
    <button type="button" onClick={() => onChange(22)}>
      mock-vehicle
    </button>
  ),
}))

vi.mock('../shared/CarrierSelect', () => ({
  CarrierSelect: ({ onChange }: { onChange: (id: number | null) => void }) => (
    <button type="button" onClick={() => onChange(3)}>
      mock-carrier-linked
    </button>
  ),
}))

vi.mock('../shared/TransportLocationSelect', () => ({
  TransportLocationSelect: () => <div>mock-location</div>,
}))

vi.mock('@/features/yards/components/YardSelect', () => ({
  YardSelect: () => <div>mock-yard</div>,
}))

vi.mock('@/features/yards/hooks/useYards', () => ({
  useYards: () => ({ data: null }),
  useYard: () => ({ data: null }),
}))

vi.mock('@/features/cities/components/CitySelect', () => ({
  CitySelect: () => <div>mock-city</div>,
}))

vi.mock('../../hooks/useTransportDrivers', () => ({
  useTransportDriverAvailability: () => ({ data: null }),
  useTransportDriver: () => ({ data: { id: 11, name_ar: 'Tnweer', driver_code: 'D-11' } }),
}))

vi.mock('../../hooks/useTransportVehicles', () => ({
  useTransportVehicleAvailability: () => ({ data: null }),
  useTransportVehicle: () => ({ data: { id: 22, plate_number: '928', vehicle_code: 'V-22' } }),
  useTransportVehicles: () => ({
    data: {
      data: [{ id: 22, plate_number: '928', vehicle_code: 'V-22', default_driver_id: 11 }],
    },
    isLoading: false,
  }),
}))

vi.mock('../../hooks/useTransportCarriers', () => ({
  useTransportCarriers: () => ({
    data: {
      data: [
        {
          id: 3,
          carrier_code: 'CAR-ABC',
          name_ar: 'ABC Transport',
          name_en: 'ABC Transport',
          contact_person_name: null,
          phone: null,
          email: null,
          cr_number: null,
          vat_number: null,
          city_id: null,
          is_active: true,
          created_at: '',
          updated_at: '',
          supplier_id: 9,
        } satisfies TransportCarrier,
      ],
    },
  }),
}))

vi.mock('../../hooks/useTransportTrips', () => ({
  useTransportTrips: () => ({ data: { data: [] } }),
}))

vi.mock('../../hooks/useTransportOrders', () => ({
  useTransportOrder: () => ({
    data: {
      id: 10,
      order_number: 'TO-10',
      status: 'in_progress',
      currency_code: 'SAR',
      client: { id: 1, name_ar: 'عميل الاختبار' },
      shipment: { id: 5, transaction_number: 'TRX-55' },
      created_at: '',
      updated_at: '',
    } satisfies TransportOrder,
    isLoading: false,
    isError: false,
  }),
  useTransportOrderContainers: () => ({
    data: containerState.current ? [containerState.current] : [],
    isLoading: false,
  }),
  useTransportOrderContainerProgress: () => ({
    data: {
      containers: [
        {
          shipment_container_id: 11,
          status: progressStatusState.current,
          trip: previousMovementState.current
            ? {
                trip_id: previousMovementState.current.id,
                trip_number: previousMovementState.current.trip_number,
                trip_status: previousMovementState.current.status,
              }
            : null,
        },
      ],
    },
  }),
  useTransportOrderContainerMovements: () => ({
    data: previousMovementState.current ? [previousMovementState.current] : [],
  }),
  useUpdateTransportOrderContainerPrice: () => ({ mutateAsync: savePrice }),
  useCreateTransportContainerMovement: () => ({ mutateAsync: createMovement }),
}))

function makeContainer(
  overrides: Partial<TransportOrderContainer> = {}
): TransportOrderContainer {
  return {
    id: 1,
    transport_order_id: 10,
    shipment_container_id: 11,
    container_number: 'ABCU1111111',
    customer_price: null,
    pickup: {
      city_id: 1,
      city: { id: 1, name_ar: 'جدة' },
      location: { id: 10, name: 'ميناء جدة' },
      uses_order_defaults: true,
    },
    delivery: {
      city_id: 2,
      city: { id: 2, name_ar: 'مكة' },
      uses_order_defaults: true,
    },
    receiver_phone: '0500000000',
    operational_status: 'unplanned',
    created_at: '',
    updated_at: '',
    ...overrides,
  }
}

function renderPage(permissions?: string[]) {
  seedAuthUser({
    roles: ['transport'],
    permissions: permissions ?? [
      'transport-trips.store',
      'transport-order-containers.index',
      'transport-order-containers.update',
      'transport-order-container-progress.show',
      'transport-trips.index',
      'transport-carriers.update',
    ],
  })
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/transport/orders/10/containers/1/dispatch']}>
        <Routes>
          <Route
            path="/transport/orders/:orderId/containers/:containerId/dispatch"
            element={<ContainerDispatchPage />}
          />
          <Route path="/transport/orders/:orderId/workspace" element={<div>workspace</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('ContainerDispatchPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    containerState.current = makeContainer()
    previousMovementState.current = null
    progressStatusState.current = 'unplanned'
    savePrice.mockResolvedValue({ customer_price: 1300 })
    createMovement.mockResolvedValue({ id: 99 })
  })

  it('opens as a full page for a container with no price', () => {
    renderPage()
    expect(screen.getByTestId('container-dispatch-page')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByTestId('dispatch-back-link')).toHaveTextContent('العودة إلى تشغيل الحاويات')
    expect(screen.getByTestId('customer-price-input')).toBeInTheDocument()
    expect(screen.getByTestId('execution-internal')).toBeInTheDocument()
  })

  it('uses the same page for AT_YARD continuation with yard as FROM', () => {
    previousMovementState.current = {
      id: 50,
      trip_number: 'TRP-1',
      transport_order_id: 10,
      status: 'completed',
      destination_type: 'company_yard',
      company_yard: { id: 5, name: 'ساحة ABC', city_id: 9 },
      delivery: { city_id: 9, city: { id: 9, name_ar: 'الرياض' } },
      execution_mode: 'external',
      created_at: '',
      updated_at: '',
    }
    progressStatusState.current = 'at_yard'
    containerState.current = makeContainer({
      customer_price: 1300,
      operational_status: 'at_yard',
    })
    renderPage()
    expect(screen.getByTestId('container-dispatch-page')).toBeInTheDocument()
    expect(screen.getByText('متابعة النقل')).toBeInTheDocument()
    expect(screen.getByTestId('dispatch-from')).toHaveTextContent('ساحة ABC')
    expect(screen.getByTestId('dispatch-from')).not.toHaveTextContent('ميناء جدة')
    expect(screen.getByTestId('execution-internal')).toBeInTheDocument()
    expect(screen.getByTestId('execution-external')).toBeInTheDocument()
  })

  it('saves a new price then creates the movement and returns to the workspace', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.type(screen.getByTestId('customer-price-input'), '1300')
    await user.click(screen.getByText('mock-driver'))
    await user.click(screen.getByText('mock-vehicle'))
    await user.click(screen.getByTestId('dispatch-submit'))
    await waitFor(() => expect(savePrice).toHaveBeenCalledTimes(1))
    expect(savePrice).toHaveBeenCalledWith({
      orderId: 10,
      containerId: 1,
      data: { customer_price: 1300 },
    })
    expect(createMovement).toHaveBeenCalledTimes(1)
    expect(savePrice.mock.invocationCallOrder[0]).toBeLessThan(
      createMovement.mock.invocationCallOrder[0]
    )
    expect(navigateMock).toHaveBeenCalledWith('/transport/orders/10/workspace', { replace: true })
  })

  it('does not create a movement when price save fails', async () => {
    const user = userEvent.setup()
    savePrice.mockRejectedValue(new Error('price failed'))
    renderPage()
    await user.type(screen.getByTestId('customer-price-input'), '1300')
    await user.click(screen.getByText('mock-driver'))
    await user.click(screen.getByText('mock-vehicle'))
    await user.click(screen.getByTestId('dispatch-submit'))
    await waitFor(() => expect(screen.getByTestId('dispatch-submit-error')).toBeInTheDocument())
    expect(createMovement).not.toHaveBeenCalled()
    expect(navigateMock).not.toHaveBeenCalled()
    expect(screen.getByTestId('container-dispatch-page')).toBeInTheDocument()
  })

  it('keeps the saved price when movement creation fails', async () => {
    const user = userEvent.setup()
    createMovement.mockRejectedValue(new Error('movement failed'))
    renderPage()
    await user.type(screen.getByTestId('customer-price-input'), '1300')
    await user.click(screen.getByText('mock-driver'))
    await user.click(screen.getByText('mock-vehicle'))
    await user.click(screen.getByTestId('dispatch-submit'))
    await waitFor(() => expect(screen.getByTestId('dispatch-submit-error')).toBeInTheDocument())
    expect(savePrice).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId('customer-price-input')).toHaveValue(1300)
    expect(navigateMock).not.toHaveBeenCalled()
  })

  it('shows an existing price as read-only without a price update permission', () => {
    containerState.current = makeContainer({ customer_price: 1600 })
    renderPage([
      'transport-trips.store',
      'transport-order-containers.index',
      'transport-order-container-progress.show',
      'transport-trips.index',
    ])
    expect(screen.getByTestId('customer-price-readonly')).toBeInTheDocument()
    expect(screen.queryByTestId('customer-price-input')).not.toBeInTheDocument()
    expect(screen.getByTestId('dispatch-submit')).toBeInTheDocument()
  })

  it('lets a transport employee with the price permission edit the container selling price', () => {
    containerState.current = makeContainer({ customer_price: 1600 })
    renderPage([
      'transport-trips.store',
      'transport-order-containers.index',
      'transport-order-containers.price',
      'transport-order-container-progress.show',
      'transport-trips.index',
    ])
    expect(screen.getByTestId('customer-price-input')).toBeInTheDocument()
    expect(screen.queryByTestId('customer-price-readonly')).not.toBeInTheDocument()
  })

  it('hides the preparation workspace when the user cannot create a movement', () => {
    renderPage(['transport-order-containers.index'])
    expect(screen.getByText('ليست لديك صلاحية تجهيز حركة النقل.')).toBeInTheDocument()
    expect(screen.queryByTestId('dispatch-submit')).not.toBeInTheDocument()
  })
})
