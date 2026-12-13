import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { fixedAssetsService } from '../../api/fixedAssetsService'
import type { DepreciationRun, FixedAsset, FixedAssetCategory } from '../../types/fixedAsset.type'
import { DepreciationPage } from './DepreciationPage'
import { FixedAssetsPage } from './FixedAssetsPage'

const categories: FixedAssetCategory[] = [
  { id: 1, name_ar: 'السيارات', name_en: 'Vehicles', useful_life_months: 60, is_active: true, asset_account: null, accumulated_account: null },
]

const asset: FixedAsset = {
  id: 7, number: 'FA-000001', name: 'شاحنة مرسيدس', category: { id: 1, name_ar: 'السيارات', name_en: 'Vehicles' },
  vehicle: { id: 3, plate_number: 'ABC 123' }, source: 'purchase', purchase_invoice: { id: 9, number: 'PI-000004' },
  acquisition_date: '2026-10-10', in_service_date: '2026-10-10', useful_life_months: 60, salvage_value: '0.00',
  cost: '120000.00', accumulated_depreciation: '4000.00', book_value: '116000.00', monthly_depreciation: '2000.00',
  status: 'active', notes: null, cancelled_at: null,
}

const run = (id: number, month: string, status: 'posted' | 'cancelled' = 'posted'): DepreciationRun => ({
  id, number: `DR-00000${id}`, month, total: '2000.00', status, created_by: 'محاسب', created_at: null, cancel_reason: null, cancelled_at: null,
  lines: [{ fixed_asset_id: 7, number: 'FA-000001', name: 'شاحنة مرسيدس', vehicle: 'ABC 123', amount: '2000.00' }],
})

function renderPage(page: React.ReactNode, permissions: string[]) {
  seedAuthUser({ roles: ['accounts'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{page}</MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('fixed assets', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(fixedAssetsService, 'categories').mockResolvedValue(categories)
  })

  it('lists assets with cost, depreciation and book value; an opening asset is added from the dialog', async () => {
    vi.spyOn(fixedAssetsService, 'list').mockResolvedValue({ data: [asset], meta: { current_page: 1, last_page: 1, per_page: 20, total: 1, from: 1, to: 1 }, links: {} } as never)
    const add = vi.spyOn(fixedAssetsService, 'addOpening').mockResolvedValue({ ...asset, id: 8, source: 'opening' })
    const user = userEvent.setup()
    renderPage(<FixedAssetsPage />, ['fixed-assets.index', 'fixed-assets.store', 'fixed-assets.update'])

    const row = (await screen.findByText('FA-000001')).closest('tr') as HTMLElement
    expect(within(row).getByText('PI-000004')).toBeInTheDocument()
    expect(within(row).getByText(/116,000/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /أصل قديم/ }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('اسم الأصل'), 'مكتب')
    await user.type(within(dialog).getByLabelText('تاريخ الشراء'), '2025-11-01')
    await user.type(within(dialog).getByLabelText('التكلفة الأصلية'), '12000')
    await user.type(within(dialog).getByLabelText('الإهلاك المتراكم'), '2200')
    await user.click(within(dialog).getByRole('button', { name: 'حفظ' }))

    await waitFor(() => expect(add).toHaveBeenCalled())
    expect(add.mock.calls[0][0]).toMatchObject({ fixed_asset_category_id: 1, name: 'مكتب', acquisition_date: '2025-11-01', cost: 12000, accumulated_depreciation: 2200 })
  })

  it('previews and runs the next month; only the latest run can be cancelled', async () => {
    vi.spyOn(fixedAssetsService, 'preview').mockResolvedValue({
      month: '2026-12', month_end: '2026-12-31', can_run: false, total: '2000.00',
      lines: [{ fixed_asset_id: 7, number: 'FA-000001', name: 'شاحنة مرسيدس', vehicle_id: 3, cost: '120000.00', accumulated_before: '4000.00', amount: '2000.00', book_value_after: '114000.00' }],
    })
    vi.spyOn(fixedAssetsService, 'runs').mockResolvedValue([run(2, '2026-11'), run(1, '2026-10')])
    const cancel = vi.spyOn(fixedAssetsService, 'cancelRun').mockResolvedValue(run(2, '2026-11', 'cancelled'))
    const user = userEvent.setup()
    renderPage(<DepreciationPage />, ['fixed-assets.index', 'fixed-assets.depreciate', 'fixed-assets.cancel-depreciation'])

    const preview = await screen.findByTestId('depreciation-preview')
    expect(await within(preview).findByText(/114,000/)).toBeInTheDocument()
    expect(within(preview).getByRole('button', { name: /تشغيل إهلاك الشهر/ })).toBeDisabled()

    const buttons = await screen.findAllByRole('button', { name: /إلغاء الإهلاك/ })
    expect(buttons).toHaveLength(1)
    await user.click(buttons[0])
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('السبب'), 'خطأ في التكلفة')
    await user.click(within(dialog).getByRole('button', { name: 'إلغاء الإهلاك' }))
    await waitFor(() => expect(cancel).toHaveBeenCalledWith(2, 'خطأ في التكلفة'))
  })
})
