import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { driverAllowanceRateService } from '../../api/driverAllowanceRateService'
import type { DriverAllowanceRate } from '../../types/driverAllowanceRate.type'
import { driverServiceAllowanceService } from '../../api/driverServiceAllowanceService'
import type { DriverServiceAllowance } from '../../types/driverServiceAllowance.type'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import { DriverAllowanceRatesPage } from './DriverAllowanceRatesPage'

vi.mock('@/features/places/components/PlacePicker', () => ({
  PlacePicker: ({ value, onChange }: { value: { type: string; id: number }; onChange: (v: unknown) => void }) => (
    <button type="button" data-testid={`pick-${value.type}`} onClick={() => onChange({ type: value.type, id: value.type === 'port' ? 11 : 22 })}>
      {value.id || 'pick'}
    </button>
  ),
}))

vi.mock('@/components/shared/ResourceOptionSelect', () => ({
  ResourceOptionSelect: ({ value, onChange }: { value: number | null; onChange: (id: number | null) => void }) => (
    <select data-testid="service-select" value={value ?? ''} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}>
      <option value="">—</option>
      <option value="7">تحميل</option>
    </select>
  ),
}))

const allowance: DriverServiceAllowance = {
  id: 5,
  service_id: 7,
  service: { id: 7, code: 'LOAD', name_ar: 'تحميل', name_en: null },
  amount: '75.00',
  is_active: true,
  notes: null,
  created_at: '',
  updated_at: '',
}

const rate: DriverAllowanceRate = {
  id: 1,
  from_place_id: 11,
  to_place_id: 22,
  from_place: { id: 11, type: 'port', name_ar: 'جدة الإسلامي', name_en: null },
  to_place: { id: 22, type: 'city', name_ar: 'مكة', name_en: null },
  amount: '250.00',
  is_active: true,
  notes: null,
  created_at: '',
  updated_at: '',
}

function renderPage(permissions: string[]) {
  seedAuthUser({ roles: ['transport'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <DriverAllowanceRatesPage />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('DriverAllowanceRatesPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(driverAllowanceRateService, 'getAll').mockResolvedValue({
      data: [rate],
      meta: { total: 1, per_page: 15, current_page: 1, last_page: 1 },
    } as never)
    vi.spyOn(driverServiceAllowanceService, 'getAll').mockResolvedValue({
      data: [allowance],
      meta: { total: 1, per_page: 15, current_page: 1, last_page: 1 },
    } as never)
  })

  it('lists each route with its from / to places and amount', async () => {
    renderPage(['driver-allowance-rates.index'])

    expect(await screen.findByText('ميناء جدة الإسلامي')).toBeInTheDocument()
    expect(screen.getByText('مكة')).toBeInTheDocument()
    expect(screen.getByText(formatMoney('250.00'))).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /إضافة وجهة/ })).not.toBeInTheDocument()
  })

  it('adds a route with an amount typed in Arabic digits', async () => {
    const user = userEvent.setup()
    const create = vi.spyOn(driverAllowanceRateService, 'create').mockResolvedValue(rate)
    renderPage(['driver-allowance-rates.index', 'driver-allowance-rates.store'])

    await user.click(await screen.findByRole('button', { name: /إضافة وجهة/ }))
    const form = screen.getByTestId('driver-allowance-form')
    await user.click(within(form).getByTestId('pick-port'))
    await user.click(within(form).getByTestId('pick-city'))
    await user.type(within(form).getByLabelText(/مبلغ رد السائق/), '٣٢٠٫٥')
    await user.click(within(form).getByRole('button', { name: 'حفظ' }))

    await waitFor(() =>
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({ from_place_id: 11, to_place_id: 22, amount: 320.5, is_active: true })
      )
    )
  })

  it('requires the amount', async () => {
    const user = userEvent.setup()
    const create = vi.spyOn(driverAllowanceRateService, 'create')
    renderPage(['driver-allowance-rates.index', 'driver-allowance-rates.store'])

    await user.click(await screen.findByRole('button', { name: /إضافة وجهة/ }))
    const form = screen.getByTestId('driver-allowance-form')
    await user.click(within(form).getByTestId('pick-port'))
    await user.click(within(form).getByTestId('pick-city'))
    await user.click(within(form).getByRole('button', { name: 'حفظ' }))

    expect(await within(form).findByText('المبلغ مطلوب')).toBeInTheDocument()
    expect(create).not.toHaveBeenCalled()
  })

  it('lists the shipment services tab with each service amount', async () => {
    const user = userEvent.setup()
    renderPage(['driver-allowance-rates.index'])

    await user.click(await screen.findByRole('tab', { name: /خدمات الشحنة/ }))

    expect(await screen.findByText('تحميل')).toBeInTheDocument()
    expect(screen.getByText(formatMoney('75.00'))).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /إضافة خدمة/ })).not.toBeInTheDocument()
  })

  it('adds a fixed amount for a service', async () => {
    const user = userEvent.setup()
    const create = vi.spyOn(driverServiceAllowanceService, 'create').mockResolvedValue(allowance)
    renderPage(['driver-allowance-rates.index', 'driver-allowance-rates.store'])

    await user.click(await screen.findByRole('tab', { name: /خدمات الشحنة/ }))
    await user.click(await screen.findByRole('button', { name: /إضافة خدمة/ }))
    const form = screen.getByTestId('driver-service-allowance-form')
    await user.click(within(form).getByRole('button', { name: 'حفظ' }))
    expect(await within(form).findByText('الخدمة مطلوبة')).toBeInTheDocument()

    await user.selectOptions(within(form).getByTestId('service-select'), '7')
    await user.type(within(form).getByLabelText(/مبلغ رد السائق/), '٨٠')
    await user.click(within(form).getByRole('button', { name: 'حفظ' }))

    await waitFor(() =>
      expect(create).toHaveBeenCalledWith(expect.objectContaining({ service_id: 7, amount: 80, is_active: true }))
    )
  })
})
