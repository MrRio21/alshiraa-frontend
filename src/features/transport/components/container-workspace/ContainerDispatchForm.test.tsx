import type React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { ContainerDispatchForm } from './ContainerDispatchForm'
import type { TransportCarrier } from '../../types/transportCarrier.types'
import type { TransportOrderContainer } from '../../types/transportOrder.type'
import type { TransportTrip } from '../../types/transportTrip.type'

vi.mock('../shared/TransportDriverSelect', () => ({
  TransportDriverSelect: ({ onChange }: { onChange: (id: number | null) => void }) => (
    <button type="button" onClick={() => onChange(11)}>
      mock-driver
    </button>
  ),
}))

vi.mock('../shared/TransportVehicleSelect', () => ({
  TransportVehicleSelect: ({
    onChange,
  }: {
    onChange: (id: number | null) => void
  }) => (
    <button type="button" onClick={() => onChange(22)}>
      mock-vehicle
    </button>
  ),
}))

vi.mock('../shared/CarrierSelect', () => ({
  CarrierSelect: ({ onChange }: { onChange: (id: number | null) => void }) => (
    <div>
      <button type="button" onClick={() => onChange(3)}>
        mock-carrier-linked
      </button>
      <button type="button" onClick={() => onChange(4)}>
        mock-carrier-unlinked
      </button>
    </div>
  ),
}))

vi.mock('../shared/TransportLocationSelect', () => ({
  TransportLocationSelect: ({
    value,
    selectedFallback,
    cityId,
  }: {
    value: number | null
    selectedFallback?: { id: number; name: string } | null
    cityId?: number | null
  }) => (
    <div data-testid="mock-location">
      {value
        ? selectedFallback?.id === value
          ? selectedFallback.name
          : `location-${value}`
        : 'no-location'}
      {cityId ? <span data-testid="mock-location-city">{cityId}</span> : null}
    </div>
  ),
}))

vi.mock('@/features/places/hooks/usePlaceOptions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/places/hooks/usePlaceOptions')>()),
  usePlaceOptions: () => ({
    data: [
      { id: 101, type: 'port', source_id: 1, city_id: 1, name: 'ميناء جدة' },
      { id: 102, type: 'city', source_id: 2, city_id: 2, name: 'مكة' },
    ],
    isLoading: false,
    error: null,
  }),
}))

vi.mock('@/features/yards/components/YardSelect', () => ({
  YardSelect: ({ onChange }: { onChange: (id: number | null) => void }) => (
    <button type="button" onClick={() => onChange(77)}>
      mock-yard
    </button>
  ),
}))

vi.mock('@/features/yards/hooks/useYards', () => ({
  useYards: () => ({ data: null }),
  useYard: (id?: number) => ({
    data:
      id === 77
        ? { id: 77, name: 'XYZ', name_ar: 'XYZ', code: 'Y-77', city_id: 8 }
        : id === 5
          ? { id: 5, name: 'ABC Yard', name_ar: 'ساحة ABC', code: 'Y-5', city_id: 9 }
          : null,
  }),
}))

vi.mock('@/features/cities/components/CitySelect', () => ({
  CitySelect: () => <div>mock-city</div>,
}))

vi.mock('../../hooks/useTransportDrivers', () => ({
  useTransportDriverAvailability: () => ({ data: null }),
  useTransportDriver: () => ({ data: { id: 11, name_ar: 'Ahmed', driver_code: 'D-11' } }),
}))

vi.mock('../../hooks/useTransportVehicles', () => ({
  useTransportVehicleAvailability: () => ({ data: null }),
  useTransportVehicle: () => ({ data: { id: 22, plate_number: 'ABC-123', vehicle_code: 'V-22' } }),
  useTransportVehicles: () => ({
    data: {
      data: [
        {
          id: 22,
          plate_number: 'ABC-123',
          vehicle_code: 'V-22',
          default_driver_id: 11,
        },
      ],
    },
    isLoading: false,
  }),
}))

const container: TransportOrderContainer = {
  id: 1,
  transport_order_id: 10,
  shipment_container_id: 11,
  container_number: 'ABCU1111111',
  customer_price: 1600,
  pickup: {
    place_id: 101,
    city_id: 1,
    city: { id: 1, name_ar: 'جدة' },
    location_id: 10,
    location: { id: 10, name: 'ميناء جدة' },
    uses_order_defaults: true,
  },
  delivery: {
    place_id: 102,
    city_id: 2,
    city: { id: 2, name_ar: 'مكة' },
    location: { id: 20, name: 'مستودع العميل' },
    uses_order_defaults: true,
  },
  receiver_name: 'Ali',
  receiver_phone: '0500000000',
  uses_order_receiver_defaults: true,
  operational_status: 'unplanned',
  created_at: '',
  updated_at: '',
}

const carriers: TransportCarrier[] = [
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
    supplier: { id: 9, name_ar: 'ABC Transport Supplier' },
  },
  {
    id: 4,
    carrier_code: 'CAR-NONE',
    name_ar: 'Unlinked Carrier',
    name_en: null,
    contact_person_name: null,
    phone: null,
    email: null,
    cr_number: null,
    vat_number: null,
    city_id: null,
    is_active: true,
    created_at: '',
    updated_at: '',
    supplier_id: null,
    supplier: null,
  },
]

function renderForm(
  onSubmit = vi.fn(),
  options?: {
    previousMovement?: TransportTrip | null
    progressStatus?: string | null
    container?: TransportOrderContainer
    permissions?: string[]
    extra?: React.ReactNode
  }
) {
  seedAuthUser({
    roles: ['transport'],
    permissions: options?.permissions ?? [
      'transport-trips.store',
      'transport-carriers.update',
      'transport-drivers.availability',
      'transport-vehicles.availability',
    ],
  })
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <ContainerDispatchForm
          container={options?.container ?? container}
          carriers={carriers}
          previousMovement={options?.previousMovement}
          progressStatus={options?.progressStatus}
          onSubmit={onSubmit}
          extra={options?.extra}
          onCancel={() => undefined}
        />
      </MemoryRouter>
    </QueryClientProvider>
  )
  return onSubmit
}

function submitted(onSubmit: ReturnType<typeof vi.fn>) {
  return onSubmit.mock.calls[0][0]
}

describe('ContainerDispatchForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows Internal / External first and never rented', () => {
    renderForm()
    const method = screen.getByTestId('dispatch-method-section')
    expect(within(method).getByTestId('execution-internal')).toHaveTextContent('نقل داخلي')
    expect(within(method).getByTestId('execution-external')).toHaveTextContent('ناقل خارجي')
    expect(screen.queryByRole('button', { name: 'rented' })).not.toBeInTheDocument()
    expect(screen.queryByText('نقل مستأجر')).not.toBeInTheDocument()
  })

  it('does not show Customer / Company Yard / External Yard as the first choice', () => {
    renderForm()
    expect(screen.queryByTestId('destination-customer')).not.toBeInTheDocument()
    expect(screen.queryByTestId('destination-company_yard')).not.toBeInTheDocument()
    expect(screen.queryByTestId('destination-external_yard')).not.toBeInTheDocument()
    expect(screen.queryByTestId('yard-kind-company_yard')).not.toBeInTheDocument()
    expect(screen.getByTestId('yard-delivery-toggle')).not.toBeChecked()
  })

  it('shows driver and vehicle for internal and hides carrier cost', async () => {
    const user = userEvent.setup()
    renderForm()
    await user.click(screen.getByTestId('execution-internal'))
    expect(screen.getByTestId('internal-execution-fields')).toBeInTheDocument()
    expect(within(screen.getByTestId('internal-execution-fields')).getByText('السائق')).toBeInTheDocument()
    expect(within(screen.getByTestId('internal-execution-fields')).getByText('السيارة')).toBeInTheDocument()
    expect(screen.queryByTestId('external-execution-fields')).not.toBeInTheDocument()
    expect(screen.queryByTestId('supplier-cost')).not.toBeInTheDocument()
  })

  it('shows the carrier for external without fleet and without a carrier cost field', async () => {
    const user = userEvent.setup()
    renderForm()
    await user.click(screen.getByTestId('execution-external'))
    expect(screen.getByTestId('external-execution-fields')).toBeInTheDocument()
    expect(within(screen.getByTestId('external-execution-fields')).getByText('شركة النقل')).toBeInTheDocument()
    expect(screen.queryByText('تكلفة الناقل')).not.toBeInTheDocument()
    expect(screen.queryByTestId('internal-execution-fields')).not.toBeInTheDocument()
    expect(screen.queryByTestId('supplier-cost')).not.toBeInTheDocument()
  })

  it('does not render supplier identity or a supplier selector in dispatch', async () => {
    const user = userEvent.setup()
    renderForm()
    await user.click(screen.getByTestId('execution-external'))
    await user.click(screen.getByText('mock-carrier-linked'))
    expect(screen.queryByText('ABC Transport Supplier')).not.toBeInTheDocument()
    expect(screen.queryByText('المورد المرتبط')).not.toBeInTheDocument()
    expect(screen.queryByText(/supplier_id/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText('المورد')).not.toBeInTheDocument()
  })

  it('blocks a carrier without a linked supplier using a business-friendly message', async () => {
    const user = userEvent.setup()
    renderForm()
    await user.click(screen.getByTestId('execution-external'))
    await user.click(screen.getByText('mock-carrier-unlinked'))
    const warning = screen.getByTestId('carrier-incomplete-setup')
    expect(warning).toHaveTextContent(
      'شركة النقل غير مكتملة الإعداد. يرجى ربطها بمورد قبل استخدامها.'
    )
    expect(warning).not.toHaveTextContent('supplier_id')
    expect(warning).not.toHaveTextContent('Supplier relation')
    expect(screen.getByText('تعديل شركة النقل')).toBeInTheDocument()
    expect(screen.getByTestId('dispatch-submit')).toBeDisabled()
  })

  it('submits a linked carrier without exposing supplier in the summary', async () => {
    const user = userEvent.setup()
    const onSubmit = renderForm()
    await user.click(screen.getByTestId('execution-external'))
    await user.click(screen.getByText('mock-carrier-linked'))
    const summary = screen.getByTestId('dispatch-summary')
    expect(summary).toHaveTextContent('ناقل خارجي')
    expect(summary).toHaveTextContent('ABC Transport')
    expect(summary).not.toHaveTextContent('تكلفة الناقل')
    expect(summary).not.toHaveTextContent('ABC Transport Supplier')
    expect(summary.textContent).not.toMatch(/supplier_id/i)
    await user.click(screen.getByTestId('dispatch-submit'))
    expect(submitted(onSubmit).payload).toEqual(
      expect.objectContaining({
        execution_type: 'external',
        destination_type: 'customer',
        carrier_id: 3,
      })
    )
    expect(submitted(onSubmit).payload).not.toHaveProperty('supplier_cost')
    expect(submitted(onSubmit).payload).not.toHaveProperty('driver_id')
    expect(submitted(onSubmit).payload).not.toHaveProperty('company_yard_id')
  })

  it('submits destination_type=customer automatically when yard toggle is off', async () => {
    const user = userEvent.setup()
    const onSubmit = renderForm()
    await user.click(screen.getByText('mock-driver'))
    await user.click(screen.getByText('mock-vehicle'))
    await user.click(screen.getByTestId('dispatch-submit'))
    expect(submitted(onSubmit).payload).toEqual(
      expect.objectContaining({
        execution_type: 'internal',
        destination_type: 'customer',
        driver_id: 11,
        vehicle_id: 22,
        pickup_place_id: 101,
        pickup_location_id: 10,
        delivery_place_id: 102,
        delivery_location_id: 20,
      })
    )
    expect(submitted(onSubmit).payload).not.toHaveProperty('company_yard_id')
    expect(submitted(onSubmit).payload).not.toHaveProperty('external_yard_name')
  })

  it('shows the saved delivery location as text and opens the selects on change', async () => {
    const user = userEvent.setup()
    renderForm()
    const place = screen.getByTestId('dispatch-to-place')
    expect(place).toHaveTextContent('مستودع العميل')
    expect(place).toHaveTextContent('مكة')
    expect(within(screen.getByTestId('dispatch-to')).queryByTestId('mock-location-city')).not.toBeInTheDocument()

    await user.click(within(place).getByRole('button', { name: 'تغيير' }))
    expect(within(screen.getByTestId('dispatch-to')).getByTestId('mock-location-city')).toHaveTextContent('2')
  })

  it('shows a port pickup by the port name, not the city', () => {
    renderForm(vi.fn(), {
      container: {
        ...container,
        pickup: {
          city_id: 1,
          city: { id: 1, name_ar: 'جدة' },
          location_id: 10,
          location: { id: 10, name: 'ميناء جدة الإسلامي', location_type: 0, location_code: 'PORT-JED' },
          uses_order_defaults: true,
        },
      },
    })
    const from = screen.getByTestId('dispatch-from-place')
    expect(from.querySelector('p')).toHaveTextContent('ميناء جدة الإسلامي')
    expect(from).toHaveTextContent('جدة')
  })

  it('shows the delivery map link when the location has one', () => {
    renderForm(vi.fn(), {
      container: {
        ...container,
        delivery: { ...container.delivery, location_url: 'https://maps.example/site' },
      },
    })
    expect(screen.getByTestId('dispatch-to-place-map')).toHaveAttribute('href', 'https://maps.example/site')
  })

  it('fills the linked company vehicle when a driver is selected', async () => {
    const user = userEvent.setup()
    const onSubmit = renderForm()
    await user.click(screen.getByText('mock-driver'))
    expect(screen.getByTestId('internal-execution-fields')).toHaveTextContent('المركبة المقترحة للسائق')
    await user.click(screen.getByTestId('dispatch-submit'))
    expect(submitted(onSubmit).payload).toEqual(
      expect.objectContaining({
        driver_id: 11,
        vehicle_id: 22,
      })
    )
  })

  it('reveals company/external yard choice only after the yard toggle is on', async () => {
    const user = userEvent.setup()
    const onSubmit = renderForm()
    await user.click(screen.getByText('mock-driver'))
    await user.click(screen.getByText('mock-vehicle'))
    expect(screen.getByTestId('yard-delivery-toggle')).not.toBeChecked()
    await user.click(screen.getByTestId('yard-delivery-toggle'))
    expect(screen.getByText('نوع الساحة')).toBeInTheDocument()
    expect(screen.getByTestId('yard-kind-company_yard')).toHaveTextContent('ساحة الشركة')
    expect(screen.getByTestId('yard-kind-external_yard')).toHaveTextContent('ساحة خارجية')
    await user.click(screen.getByText('mock-yard'))
    await user.click(screen.getByTestId('dispatch-submit'))
    expect(submitted(onSubmit).payload).toEqual(
      expect.objectContaining({
        destination_type: 'company_yard',
        company_yard_id: 77,
        execution_type: 'internal',
      })
    )
  })

  it('submits external yard fields and clears them when the yard toggle is turned off', async () => {
    const user = userEvent.setup()
    const onSubmit = renderForm()
    await user.click(screen.getByText('mock-driver'))
    await user.click(screen.getByText('mock-vehicle'))
    await user.click(screen.getByTestId('yard-delivery-toggle'))
    await user.click(screen.getByTestId('yard-kind-external_yard'))
    await user.type(screen.getByTestId('external-yard-name'), 'Third Party Yard')
    await user.click(screen.getByTestId('execution-external'))
    await user.click(screen.getByText('mock-carrier-linked'))
    await user.click(screen.getByTestId('dispatch-submit'))
    expect(submitted(onSubmit).payload).toEqual(
      expect.objectContaining({
        execution_type: 'external',
        destination_type: 'external_yard',
        external_yard_name: 'Third Party Yard',
        carrier_id: 3,
      })
    )

    onSubmit.mockClear()
    await user.click(screen.getByTestId('yard-delivery-toggle'))
    expect(screen.queryByTestId('external-yard-name')).not.toBeInTheDocument()
    await user.click(screen.getByTestId('dispatch-submit'))
    expect(submitted(onSubmit).payload).toEqual(
      expect.objectContaining({
        destination_type: 'customer',
        execution_type: 'external',
        carrier_id: 3,
      })
    )
    expect(submitted(onSubmit).payload).not.toHaveProperty('external_yard_name')
    expect(submitted(onSubmit).payload).not.toHaveProperty('company_yard_id')
  })

  it('clears incompatible execution fields when switching Internal and External', async () => {
    const user = userEvent.setup()
    const onSubmit = renderForm()
    await user.click(screen.getByTestId('execution-external'))
    await user.click(screen.getByText('mock-carrier-linked'))
    await user.click(screen.getByTestId('execution-internal'))
    await user.click(screen.getByText('mock-driver'))
    await user.click(screen.getByText('mock-vehicle'))
    await user.click(screen.getByTestId('dispatch-submit'))
    expect(submitted(onSubmit).payload).toEqual(
      expect.objectContaining({
        execution_type: 'internal',
        destination_type: 'customer',
        driver_id: 11,
        vehicle_id: 22,
      })
    )
    expect(submitted(onSubmit).payload).not.toHaveProperty('carrier_id')
    expect(submitted(onSubmit).payload).not.toHaveProperty('supplier_cost')
  })

  it('prefills FROM from the previous yard instead of the original port', async () => {
    const user = userEvent.setup()
    const previousMovement: TransportTrip = {
      id: 50,
      trip_number: 'TRP-1',
      transport_order_id: 10,
      status: 'completed',
      destination_type: 'company_yard',
      company_yard_id: 5,
      company_yard: { id: 5, name: 'ساحة ABC', city_id: 9 },
      pickup: {
        city_id: 1,
        city: { id: 1, name_ar: 'جدة' },
        location: { id: 10, name: 'ميناء جدة' },
      },
      delivery: { place_id: 41, city_id: 9, city: { id: 9, name_ar: 'الرياض' } },
      execution_mode: 'external',
      execution_type: 'external_carrier',
      created_at: '',
      updated_at: '',
    }
    const onSubmit = renderForm(vi.fn(), {
      previousMovement,
      progressStatus: 'at_yard',
    })
    expect(screen.getByTestId('dispatch-from')).toHaveTextContent('ساحة ABC')
    expect(screen.getByTestId('dispatch-from')).not.toHaveTextContent('ميناء جدة')
    expect(screen.getByTestId('internal-execution-fields')).toBeInTheDocument()
    await user.click(screen.getByText('mock-driver'))
    await user.click(screen.getByText('mock-vehicle'))
    await user.click(screen.getByTestId('dispatch-submit'))
    expect(submitted(onSubmit).payload).toEqual(
      expect.objectContaining({
        execution_type: 'internal',
        destination_type: 'customer',
        pickup_place_id: 41,
        delivery_place_id: 102,
      })
    )
    expect(submitted(onSubmit).payload.pickup_place_id).not.toBe(101)
  })

  it('uses an external yard as the next pickup origin', async () => {
    const user = userEvent.setup()
    const previousMovement: TransportTrip = {
      id: 51,
      trip_number: 'TRP-2',
      transport_order_id: 10,
      status: 'completed',
      destination_type: 'external_yard',
      external_yard: {
        name: 'ساحة XYZ',
        city_id: 12,
        address: 'Jeddah industrial',
        location_url: 'https://maps.example/yard',
      },
      pickup: {
        city_id: 1,
        city: { id: 1, name_ar: 'جدة' },
        location: { id: 10, name: 'ميناء جدة' },
      },
      delivery: { place_id: 77, city_id: 12 },
      created_at: '',
      updated_at: '',
    }
    const onSubmit = renderForm(vi.fn(), {
      previousMovement,
      progressStatus: 'at_yard',
    })
    expect(screen.getByTestId('dispatch-from')).toHaveTextContent('ساحة XYZ')
    expect(screen.getByTestId('dispatch-from')).not.toHaveTextContent('ميناء جدة')
    await user.click(screen.getByText('mock-driver'))
    await user.click(screen.getByText('mock-vehicle'))
    await user.click(screen.getByTestId('dispatch-submit'))
    expect(submitted(onSubmit).payload).toEqual(
      expect.objectContaining({
        pickup_place_id: 77,
        pickup_location_url: 'https://maps.example/yard',
        destination_type: 'customer',
        execution_type: 'internal',
      })
    )
  })

  it('places the documents under the run summary in the side column', () => {
    renderForm(vi.fn(), { extra: <div data-testid="docs-card">docs</div> })
    const summary = screen.getByTestId('dispatch-summary')
    const docs = screen.getByTestId('docs-card')
    expect(summary.compareDocumentPosition(docs) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(summary.closest('aside')).toContainElement(docs)
  })

  it('is a full-page layout and not a modal', () => {
    renderForm()
    expect(screen.getByTestId('dispatch-page-layout')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows FROM/TO after execution setup and hides yard fields by default', () => {
    renderForm()
    const method = screen.getByTestId('dispatch-method-section')
    const execution = screen.getByTestId('dispatch-execution-section')
    const route = screen.getByTestId('dispatch-route-section')
    const operation = screen.getByTestId('dispatch-operation-section')
    const summary = screen.getByTestId('dispatch-summary')
    expect(method.compareDocumentPosition(execution) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    // Operation data sits right under the execution card; the route is the second column.
    expect(execution.compareDocumentPosition(operation) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(operation.compareDocumentPosition(route) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(route.compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.getByTestId('dispatch-from')).toHaveTextContent('من')
    expect(screen.getByTestId('dispatch-to')).toHaveTextContent('إلى')
    expect(screen.getByTestId('yard-delivery-toggle')).not.toBeChecked()
    expect(screen.queryByText('نوع الساحة')).not.toBeInTheDocument()
  })

  it('has no price field and submits a container with no price', async () => {
    const user = userEvent.setup()
    const onSubmit = renderForm(vi.fn(), {
      container: { ...container, customer_price: null },
    })
    expect(screen.queryByTestId('dispatch-price-section')).not.toBeInTheDocument()
    expect(screen.queryByTestId('customer-price-input')).not.toBeInTheDocument()
    expect(screen.queryByTestId('summary-customer-price')).not.toBeInTheDocument()
    await user.click(screen.getByText('mock-driver'))
    await user.click(screen.getByText('mock-vehicle'))
    await user.click(screen.getByTestId('dispatch-submit'))
    expect(onSubmit).toHaveBeenCalled()
    expect(submitted(onSubmit)).not.toHaveProperty('customerPrice')
    expect(submitted(onSubmit).payload.destination_type).toBe('customer')
  })

  it('allows movement 2 to choose a different transport method from the previous yard leg', async () => {
    const user = userEvent.setup()
    const previousMovement: TransportTrip = {
      id: 50,
      trip_number: 'TRP-1',
      transport_order_id: 10,
      status: 'completed',
      destination_type: 'external_yard',
      execution_mode: 'external',
      execution_type: 'external_carrier',
      external_yard: { name: 'ساحة XYZ', city_id: 12 },
      created_at: '',
      updated_at: '',
    }
    const onSubmit = renderForm(vi.fn(), {
      previousMovement,
      progressStatus: 'at_yard',
    })
    expect(screen.getByTestId('dispatch-from')).toHaveTextContent('ساحة XYZ')
    expect(screen.getByTestId('internal-execution-fields')).toBeInTheDocument()
    await user.click(screen.getByTestId('execution-internal'))
    await user.click(screen.getByText('mock-driver'))
    await user.click(screen.getByText('mock-vehicle'))
    await user.click(screen.getByTestId('dispatch-submit'))
    expect(submitted(onSubmit).payload.execution_type).toBe('internal')
    expect(submitted(onSubmit).payload.destination_type).toBe('customer')
  })

  it('does not collect trip expenses on dispatch', () => {
    renderForm(vi.fn(), {
      permissions: [
        'transport-trips.store',
        'transport-carriers.update',
        'transport-drivers.availability',
        'transport-vehicles.availability',
        'transport-expenses.store',
      ],
    })
    expect(screen.queryByTestId('dispatch-trip-expenses')).not.toBeInTheDocument()
    expect(screen.queryByTestId('trip-expense-form')).not.toBeInTheDocument()
  })
})
