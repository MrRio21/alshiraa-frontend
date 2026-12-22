import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { fuelImportsService } from '../../api/fuelImportsService'
import { serviceExpensesService } from '../../api/serviceExpensesService'
import { accountsService } from '../../api/accountsService'
import type { FuelImport } from '../../types/fuelImport.type'
import { FuelImportsListPage } from './FuelImportsListPage'

const item = (extra: Partial<FuelImport> = {}): FuelImport => ({
  id: 3, number: 'FI-000003', status: 'draft', error: null, file_name: 'diesel-11.xlsx',
  supplier_id: 1, supplier: { id: 1, name: 'بترو آب' }, expense_account_id: 7,
  period_from: '2026-11-01T05:00:00Z', period_to: '2026-11-30T18:00:00Z', lines_count: 595, total_liters: '93801.640',
  subtotal: '187603.28', tax_amount: '28141.48', total: '215744.76', summary: null,
  confirmed_at: null, cancelled_at: null, created_at: null, ...extra,
})

function renderPage(permissions: string[]) {
  seedAuthUser({ roles: ['accounts'], permissions })
  vi.spyOn(serviceExpensesService, 'parties').mockResolvedValue([] as never)
  vi.spyOn(accountsService, 'options').mockResolvedValue([] as never)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <FuelImportsListPage />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

const page = (items: FuelImport[]) => ({ data: items, meta: { current_page: 1, last_page: 1, per_page: 15, total: items.length, from: 1, to: items.length }, links: {} })

afterEach(() => vi.restoreAllMocks())

describe('FuelImportsListPage', () => {
  it('lists statements with a link to each review', async () => {
    vi.spyOn(fuelImportsService, 'list').mockResolvedValue(page([item(), item({ id: 4, number: 'FI-000004', status: 'failed', lines_count: 0, total: null })]) as never)
    renderPage(['fuel-imports.index'])

    const link = await screen.findByRole('link', { name: 'FI-000003' })
    expect(link).toHaveAttribute('href', '/accounting/fuel-imports/3')
    const row = link.closest('tr')!
    expect(within(row).getByText('595')).toBeInTheDocument()
    expect(within(row).getByText('مسودة')).toBeInTheDocument()
    expect(within(screen.getByRole('link', { name: 'FI-000004' }).closest('tr')!).getByText('مرفوض')).toBeInTheDocument()
    // No store permission: no upload.
    expect(screen.queryByRole('button', { name: 'رفع كشف' })).not.toBeInTheDocument()
  })

  it('the upload dialog asks for the file, supplier and account', async () => {
    vi.spyOn(fuelImportsService, 'list').mockResolvedValue(page([]) as never)
    const upload = vi.spyOn(fuelImportsService, 'upload')
    const user = userEvent.setup()
    renderPage(['fuel-imports.index', 'fuel-imports.store'])

    await user.click(await screen.findByRole('button', { name: 'رفع كشف' }))
    await user.click(screen.getByRole('button', { name: 'رفع' }))
    expect(screen.getByText('اختر ملف الكشف')).toBeInTheDocument()
    expect(screen.getAllByText('هذا الحقل مطلوب')).toHaveLength(2)
    expect(upload).not.toHaveBeenCalled()
  })
})
