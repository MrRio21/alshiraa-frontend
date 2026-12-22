import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { fuelImportsService } from '../../api/fuelImportsService'
import type { FuelImport, FuelImportLine } from '../../types/fuelImport.type'
import { FuelImportDetailPage } from './FuelImportDetailPage'

const statement = (extra: Partial<FuelImport> = {}): FuelImport => ({
  id: 3, number: 'FI-000003', status: 'draft', error: null, file_name: 'diesel-11.xlsx',
  supplier_id: 1, supplier: { id: 1, name: 'بترو آب' }, expense_account_id: 7, expense_account: { id: 7, code: '5101', name: 'وقود' },
  period_from: '2026-11-01T05:00:00Z', period_to: '2026-11-30T18:00:00Z', lines_count: 2, total_liters: '500.000',
  subtotal: '869.56', tax_amount: '130.44', total: '1000.00',
  summary: { lines: 2, no_vehicle: 0, no_driver: 1, deduct: 1, deduction_total: '500.00', company_total: '500.00' },
  purchase_invoice: null, deduction_entry: null, confirmed_at: null, cancelled_at: null, created_at: null, ...extra,
})

const line = (extra: Partial<FuelImportLine> = {}): FuelImportLine => ({
  id: 11, row_number: 2, invoice_number: 'INV-1', plate: 'AEA-9166', vehicle_id: 5, vehicle: { id: 5, vehicle_code: 'V-5', plate: 'AEA-9166' },
  driver_id: 9, driver: { id: 9, driver_code: 'D-9', name: 'أحمد', compensation_type: 'trip_allowance' }, deduct: true, manual: false,
  fueled_at: '2026-11-03T05:00:00Z', fuel_type: 'Diesel', liters: '250.000', price_per_liter: '2.000', net: '434.78', tax: '65.22', total: '500.00',
  station: 'Station A', station_branch: null, delegate: null, ...extra,
})

const page = (items: FuelImportLine[]) => ({
  data: items, meta: { current_page: 1, last_page: 1, per_page: 50, total: items.length, from: 1, to: items.length }, links: {},
})

function renderPage(permissions: string[]) {
  seedAuthUser({ roles: ['accounts'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/accounting/fuel-imports/3']}>
        <Routes>
          <Route path="/accounting/fuel-imports/:importId" element={<FuelImportDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

afterEach(() => vi.restoreAllMocks())

describe('FuelImportDetailPage', () => {
  it('shows the fills with who pays and filters by the chips', async () => {
    vi.spyOn(fuelImportsService, 'get').mockResolvedValue(statement())
    const lines = vi.spyOn(fuelImportsService, 'lines').mockResolvedValue(page([
      line(),
      line({ id: 12, invoice_number: 'INV-2', driver_id: null, driver: null, deduct: false }),
    ]) as never)
    const user = userEvent.setup()
    renderPage(['fuel-imports.index', 'fuel-imports.store', 'fuel-imports.confirm'])

    const first = (await screen.findByText('INV-1')).closest('tr')!
    expect(within(first).getByText('أحمد')).toBeInTheDocument()
    expect(within(first).getByText('تُخصم من السائق')).toBeInTheDocument()
    // 05:00 UTC is 08:00 in Riyadh.
    expect(first).toHaveTextContent('08:00')
    const second = screen.getByText('INV-2').closest('tr')!
    expect(within(second).getByText('بدون سائق')).toBeInTheDocument()
    expect(within(second).getByText('على الشركة')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /بدون سائق/ }))
    await waitFor(() => expect(lines).toHaveBeenLastCalledWith(3, expect.objectContaining({ filter: 'no_driver', page: 1 })))
  })

  it('blocks confirming while a fill has no vehicle', async () => {
    vi.spyOn(fuelImportsService, 'get').mockResolvedValue(statement({ summary: { lines: 2, no_vehicle: 1, no_driver: 1, deduct: 1, deduction_total: '500.00', company_total: '500.00' } }))
    vi.spyOn(fuelImportsService, 'lines').mockResolvedValue(page([line({ vehicle_id: null, vehicle: null, driver: null, driver_id: null, deduct: false })]) as never)
    renderPage(['fuel-imports.index', 'fuel-imports.store', 'fuel-imports.confirm'])

    expect(await screen.findByText(/لوحتها مش متسجلة عندنا/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'اعتماد الكشف' })).toBeDisabled()
  })

  it('confirms after the dialog', async () => {
    vi.spyOn(fuelImportsService, 'get').mockResolvedValue(statement())
    vi.spyOn(fuelImportsService, 'lines').mockResolvedValue(page([line()]) as never)
    const confirm = vi.spyOn(fuelImportsService, 'confirm').mockResolvedValue(statement({ status: 'confirmed' }))
    const user = userEvent.setup()
    renderPage(['fuel-imports.index', 'fuel-imports.confirm'])

    await user.click(await screen.findByRole('button', { name: 'اعتماد الكشف' }))
    await user.click(screen.getByRole('button', { name: 'اعتماد' }))
    await waitFor(() => expect(confirm).toHaveBeenCalledWith(3))
  })

  it('shows the reason of a rejected file and offers no review', async () => {
    vi.spyOn(fuelImportsService, 'get').mockResolvedValue(statement({ status: 'failed', error: 'الكشف بالعربي؛ ارفع النسخة الإنجليزية', summary: null }))
    const lines = vi.spyOn(fuelImportsService, 'lines')
    renderPage(['fuel-imports.index', 'fuel-imports.store', 'fuel-imports.confirm'])

    expect(await screen.findByText('الكشف بالعربي؛ ارفع النسخة الإنجليزية')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'اعتماد الكشف' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'حذف' })).toBeInTheDocument()
    expect(lines).not.toHaveBeenCalled()
  })

  it('a viewer sees no actions on a draft', async () => {
    vi.spyOn(fuelImportsService, 'get').mockResolvedValue(statement())
    vi.spyOn(fuelImportsService, 'lines').mockResolvedValue(page([line()]) as never)
    renderPage(['fuel-imports.index'])

    expect(await screen.findByText('INV-1')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'اعتماد الكشف' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'إعادة المطابقة' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'تعديل التعبئة' })).not.toBeInTheDocument()
  })
})
