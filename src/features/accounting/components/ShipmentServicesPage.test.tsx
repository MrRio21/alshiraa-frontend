import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import { shipmentServicesService } from '../api/shipmentServicesService'
import type { AccountingShipmentDetail, ShipmentServiceItem } from '../types/shipmentService.type'
import { ShipmentServicesPage } from './ShipmentServicesPage'

vi.mock('@/components/shared/ResourceOptionSelect', () => ({
  ResourceOptionSelect: ({ value, onChange }: { value: number | null; onChange: (id: number | null) => void }) => (
    <select data-testid="service-select" value={value ?? ''} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}>
      <option value="">—</option>
      <option value="7">تخزين</option>
    </select>
  ),
}))

const detail: AccountingShipmentDetail = {
  shipment: {
    id: 3,
    transaction_number: 'TR-0003',
    transaction_date: null,
    lifecycle_status: 'open',
    client: { id: 1, name_ar: 'عميل', name_en: null },
    services_count: 1,
    services_total: '300.00',
  },
  contract: { id: 9, contract_number: 'CTR-9' },
  contract_error: null,
  trips: [
    {
      id: 41,
      trip_number: 'TRP-41',
      status: 'planned',
      planned_start_at: null,
      vehicle: { id: 1, plate_number: 'ABC 123' },
      driver: { id: 2, name_ar: 'أحمد', name_en: null },
      carrier: null,
    },
  ],
}

const item: ShipmentServiceItem = {
  id: 5,
  shipment_id: 3,
  transport_trip_id: 41,
  trip: detail.trips[0],
  service_id: 7,
  service: { id: 7, code: 'STR', name_ar: 'تخزين', name_en: null },
  quantity: '3.000',
  unit_label: 'يوم',
  contract_price: '80.00',
  price: '100.00',
  total: '300.00',
  notes: null,
  created_at: '',
  updated_at: '',
}

function renderPage(permissions: string[]) {
  seedAuthUser({ roles: ['accounts'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/accounting/shipments/3']}>
        <Routes>
          <Route path="/accounting/shipments/:shipmentId" element={<ShipmentServicesPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

const ALL = ['shipment-services.index', 'shipment-services.store', 'shipment-services.update', 'shipment-services.destroy', 'prices.view']

describe('ShipmentServicesPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(shipmentServicesService, 'shipment').mockResolvedValue(detail)
    vi.spyOn(shipmentServicesService, 'items').mockResolvedValue([item])
    vi.spyOn(shipmentServicesService, 'contractPrice').mockResolvedValue('80.00')
  })

  it('lists services with their trip, quantity and prices', async () => {
    renderPage(ALL)

    expect(await screen.findByText('TRP-41 — ABC 123 · أحمد')).toBeInTheDocument()
    expect(screen.getByText('يوم')).toBeInTheDocument()
    expect(screen.getByText(formatMoney('80.00'))).toBeInTheDocument()
    expect(screen.getAllByText(formatMoney('300.00')).length).toBeGreaterThan(0)
  })

  it('hides every amount without prices.view', async () => {
    vi.spyOn(shipmentServicesService, 'items').mockResolvedValue([{ ...item, contract_price: null, price: null, total: null }])
    renderPage(['shipment-services.index', 'shipment-services.store'])

    expect(await screen.findByText('TRP-41 — ABC 123 · أحمد')).toBeInTheDocument()
    expect(screen.queryByText('سعر العقد')).not.toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('button', { name: /إضافة خدمة/ }))
    expect(screen.queryByLabelText('السعر')).not.toBeInTheDocument()
  })

  it('adds a service on a trip and refuses a price below the contract', async () => {
    const user = userEvent.setup()
    const add = vi.spyOn(shipmentServicesService, 'add').mockResolvedValue(item)
    renderPage(ALL)

    await user.click(await screen.findByRole('button', { name: /إضافة خدمة/ }))
    const form = screen.getByTestId('shipment-service-form')
    await user.selectOptions(within(form).getByTestId('service-select'), '7')
    await user.selectOptions(within(form).getByLabelText('الرحلة / العربية'), '41')
    await user.clear(within(form).getByLabelText(/الكمية/))
    await user.type(within(form).getByLabelText(/الكمية/), '٣')
    await user.type(within(form).getByLabelText('الوحدة'), 'يوم')
    expect(await within(form).findByText(/اتركه فارغاً لسعر العقد/)).toBeInTheDocument()

    await user.type(within(form).getByLabelText('السعر'), '50')
    await user.click(within(form).getByRole('button', { name: 'حفظ' }))
    expect(await within(form).findByText('لا يمكن أن يقل السعر عن سعر العقد')).toBeInTheDocument()
    expect(add).not.toHaveBeenCalled()

    await user.clear(within(form).getByLabelText('السعر'))
    await user.type(within(form).getByLabelText('السعر'), '100')
    await user.click(within(form).getByRole('button', { name: 'حفظ' }))
    await waitFor(() =>
      expect(add).toHaveBeenCalledWith(3, expect.objectContaining({ service_id: 7, transport_trip_id: 41, quantity: 3, unit_label: 'يوم', price: 100 }))
    )
  })

  it('blocks work on a cancelled shipment', async () => {
    vi.spyOn(shipmentServicesService, 'shipment').mockResolvedValue({ ...detail, shipment: { ...detail.shipment, lifecycle_status: 'cancelled' } })
    renderPage(ALL)

    expect(await screen.findByText('الشحنة ملغاة، لا يمكن العمل عليها.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /إضافة خدمة/ })).not.toBeInTheDocument()
  })
})
