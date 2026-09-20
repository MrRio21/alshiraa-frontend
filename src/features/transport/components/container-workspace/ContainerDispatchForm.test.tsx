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
    city,
  }: {
    value: number | null
    selectedFallback?: { id: number; name: string } | null
    city?: string | null
  }) => (
    <div data-testid="mock-location">
      {value
        ? selectedFallback?.id === value
          ? selectedFallback.name
          : `location-${value}`
        : 'no-location'}
      {city ? <span data-testid="mock-location-city">{city}</span> : null}
    </div>
  ),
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
    city_id: 1,
    city: { id: 1, name_ar: 'جدة' },
    location_id: 10,
    location: { id: 10, name: 'ميناء جدة' },
    uses_order_defaults: true,
  },
  delivery: {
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
    canEditPrice?: boolean
    permissions?: string[]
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
          currencyCode="SAR"
          carriers={carriers}
          previousMovement={options?.previousMovement}
          progressStatus={options?.progressStatus}
          canEditPrice={options?.canEditPrice}
          onSubmit={onSubmit}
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

  it('shows carrier and supplier cost for external without requiring fleet', async () => {
    const user = userEvent.setup()
    renderForm()
    await user.click(screen.getByTestId('execution-external'))
    expect(screen.getByTestId('external-execution-fields')).toBeInTheDocument()
    expect(within(screen.getByTestId('external-execution-fields')).getByText('شركة النقل')).toBeInTheDocument()
    expect(within(screen.getByTestId('external-execution-fields')).getByText('تكلفة الناقل')).toBeInTheDocument()
    expect(screen.queryByTestId('internal-execution-fields')).not.toBeInTheDocument()
    expect(screen.getByTestId('supplier-cost')).toBeInTheDocument()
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
    await user.type(screen.getByTestId('supplier-cost'), '900')
    const summary = screen.getByTestId('dispatch-summary')
    expect(summary).toHaveTextContent('ناقل خارجي')
    expect(summary).toHaveTextContent('ABC Transport')
    expect(summary).toHaveTextContent('تكلفة الناقل')
    expect(summary).toHaveTextContent('SAR')
    expect(summary).not.toHaveTextContent('ABC Transport Supplier')
    expect(summary.textContent).not.toMatch(/supplier_id/i)
    await user.click(screen.getByTestId('dispatch-submit'))
    expect(submitted(onSubmit).payload).toEqual(
      expect.objectContaining({
        execution_type: 'external',
        destination_type: 'customer',
        carrier_id: 3,
        supplier_cost: 900,
      })
    )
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
        pickup_city_id: 1,
        pickup_location_id: 10,
        delivery_city_id: 2,
        delivery_location_id: 20,
      })
    )
    expect(submitted(onSubmit).payload).not.toHaveProperty('company_yard_id')
    expect(submitted(onSubmit).payload).not.toHaveProperty('external_yard_name')
  })

  it('shows the saved delivery location in the route field', () => {
    renderForm()
    const destination = screen.getByTestId('dispatch-to')
    expect(destination).toHaveTextContent('مستودع العميل')
    expect(within(destination).getByTestId('mock-location-city')).toHaveTextContent('مكة')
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
    await user.type(screen.getByTestId('supplier-cost'), '500')
    await user.click(screen.getByTestId('dispatch-submit'))
    expect(submitted(onSubmit).payload).toEqual(
      expect.objectContaining({
        execution_type: 'external',
        destination_type: 'external_yard',
        external_yard_name: 'Third Party Yard',
        carrier_id: 3,
        supplier_cost: 500,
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
        supplier_cost: 500,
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
    await user.type(screen.getByTestId('supplier-cost'), '500')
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
      delivery: { city_id: 9, city: { id: 9, name_ar: 'الرياض' } },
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
        pickup_city_id: 9,
        delivery_city_id: 2,
      })
    )
    expect(submitted(onSubmit).payload.pickup_city_id).not.toBe(1)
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
        pickup_city_id: 12,
        pickup_location_url: 'https://maps.example/yard',
        destination_type: 'customer',
        execution_type: 'internal',
      })
    )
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
    const price = screen.getByTestId('dispatch-price-section')
    const operation = screen.getByTestId('dispatch-operation-section')
    const summary = screen.getByTestId('dispatch-summary')
    expect(method.compareDocumentPosition(execution) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(execution.compareDocumentPosition(route) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(route.compareDocumentPosition(price) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(price.compareDocumentPosition(operation) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(operation.compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.getByTestId('dispatch-from')).toHaveTextContent('من')
    expect(screen.getByTestId('dispatch-to')).toHaveTextContent('إلى')
    expect(screen.getByTestId('yard-delivery-toggle')).not.toBeChecked()
    expect(screen.queryByText('نوع الساحة')).not.toBeInTheDocument()
  })

  it('lets a container with no price open preparation and enter price on the page', async () => {
    const user = userEvent.setup()
    const onSubmit = renderForm(vi.fn(), {
      container: { ...container, customer_price: null },
    })
    expect(screen.getByTestId('customer-price-input')).toHaveValue(null)
    expect(screen.queryByText(/سعر العقد/)).not.toBeInTheDocument()
    expect(screen.queryByText(/الحد الأدنى/)).not.toBeInTheDocument()
    await user.type(screen.getByTestId('customer-price-input'), '50')
    await user.click(screen.getByText('mock-driver'))
    await user.click(screen.getByText('mock-vehicle'))
    await user.click(screen.getByTestId('dispatch-submit'))
    expect(submitted(onSubmit).customerPrice).toBe(50)
    expect(submitted(onSubmit).priceChanged).toBe(true)
    expect(submitted(onSubmit).payload.destination_type).toBe('customer')
  })

  it('prefills an existing customer price and does not block a below-contract amount', async () => {
    const user = userEvent.setup()
    const onSubmit = renderForm()
    expect(screen.getByTestId('customer-price-input')).toHaveValue(1600)
    expect(screen.queryByText(/عقد/)).not.toBeInTheDocument()
    expect(screen.queryByText(/هامش/)).not.toBeInTheDocument()
    await user.clear(screen.getByTestId('customer-price-input'))
    await user.type(screen.getByTestId('customer-price-input'), '1')
    await user.click(screen.getByText('mock-driver'))
    await user.click(screen.getByText('mock-vehicle'))
    await user.click(screen.getByTestId('dispatch-submit'))
    expect(onSubmit).toHaveBeenCalled()
    expect(submitted(onSubmit).customerPrice).toBe(1)
    expect(submitted(onSubmit).priceChanged).toBe(true)
    expect(screen.queryByText(/أقل من/)).not.toBeInTheDocument()
  })

  it('keeps carrier cost separate from customer price in the summary', async () => {
    const user = userEvent.setup()
    renderForm()
    await user.click(screen.getByTestId('execution-external'))
    await user.click(screen.getByText('mock-carrier-linked'))
    await user.type(screen.getByTestId('supplier-cost'), '900')
    expect(screen.getByTestId('summary-carrier-cost')).toHaveTextContent('تكلفة الناقل')
    expect(screen.getByTestId('summary-customer-price')).toHaveTextContent('سعر النقل')
    expect(screen.getByTestId('summary-customer-price')).not.toHaveTextContent('900')
  })

  it('labels internal price as cargo price and drops the customer subtitle', async () => {
    const user = userEvent.setup()
    renderForm()
    expect(screen.getByTestId('dispatch-price-section')).toHaveTextContent('سعر الحمولة')
    expect(screen.getByTestId('summary-customer-price')).toHaveTextContent('سعر الحمولة')
    expect(screen.queryByText('سعر النقل على العميل')).not.toBeInTheDocument()
    await user.click(screen.getByTestId('execution-external'))
    expect(screen.getByTestId('dispatch-price-section')).toHaveTextContent('سعر النقل')
    expect(screen.getByTestId('summary-customer-price')).toHaveTextContent('سعر النقل')
    expect(screen.getByTestId('dispatch-price-section')).not.toHaveTextContent('سعر الحمولة')
  })

  it('shows the existing price as read-only when the user cannot edit price', () => {
    renderForm(vi.fn(), { canEditPrice: false })
    expect(screen.getByTestId('customer-price-readonly')).toHaveTextContent('SAR')
    expect(screen.queryByTestId('customer-price-input')).not.toBeInTheDocument()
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
