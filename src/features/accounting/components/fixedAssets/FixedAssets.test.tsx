import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { pickOption } from '@/test/pickOption'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { fixedAssetsService } from '../../api/fixedAssetsService'
import type { DepreciationRun, FixedAsset, FixedAssetCategory, FixedAssetDisposal, FixedAssetDisposalPreview } from '../../types/fixedAsset.type'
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

  it('shows the summary of the filtered active assets above the register', async () => {
    vi.spyOn(fixedAssetsService, 'list').mockResolvedValue({
      data: [asset],
      meta: { current_page: 1, last_page: 1, per_page: 20, total: 1, from: 1, to: 1 },
      links: {},
      summary: { active_count: 2, cost: '17000.00', accumulated_depreciation: '3200.00', book_value: '13800.00' },
    } as never)
    renderPage(<FixedAssetsPage />, ['fixed-assets.index'])

    expect(await screen.findByTestId('summary-cost')).toHaveTextContent('17,000.00')
    expect(screen.getByTestId('summary-accumulated')).toHaveTextContent('3,200.00')
    expect(screen.getByTestId('summary-book')).toHaveTextContent('13,800.00')
    expect(screen.getByTestId('summary-count')).toHaveTextContent('2')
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

  it('sells an asset: shows the book value and the loss before saving, and sends the sale', async () => {
    vi.spyOn(fixedAssetsService, 'list').mockResolvedValue({ data: [asset], meta: { current_page: 1, last_page: 1, per_page: 20, total: 1, from: 1, to: 1 }, links: {} } as never)
    const preview: FixedAssetDisposalPreview = {
      disposal_date: '2026-12-13', cost: '120000.00', accumulated_depreciation: '4000.00', book_value: '116000.00', blocked_reason: null,
      cash_accounts: [{ id: 5, code: '1101001', name: 'الخزينة الرئيسية', kind: 'cash_box', balance: '0.00' }], vat_registered: true, tax_rate: '15.00',
    }
    vi.spyOn(fixedAssetsService, 'disposalPreview').mockResolvedValue(preview)
    const dispose = vi.spyOn(fixedAssetsService, 'dispose').mockResolvedValue({ id: 1 } as FixedAssetDisposal)
    const user = userEvent.setup()
    renderPage(<FixedAssetsPage />, ['fixed-assets.index', 'fixed-assets.dispose'])

    await user.click(await screen.findByRole('button', { name: 'بيع أو تكهين FA-000001' }))
    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByText(/116,000/)).toBeInTheDocument()
    const save = within(dialog).getByRole('button', { name: 'تسجيل البيع' })
    expect(save).toBeDisabled()

    await pickOption(user, within(dialog).getByLabelText('استُلم في'), '5')
    await user.type(within(dialog).getByLabelText('سعر البيع'), '100000')
    await user.click(within(dialog).getByLabelText(/خاضع للضريبة/))
    await user.type(within(dialog).getByLabelText('المشتري (اختياري)'), 'شركة النقل السريع')
    expect(within(dialog).getByTestId('disposal-gain-loss')).toHaveTextContent(/الخسارة.*16,000/)
    await user.click(save)

    await waitFor(() => expect(dispose).toHaveBeenCalled())
    expect(dispose.mock.calls[0][0]).toBe(7)
    expect(dispose.mock.calls[0][1]).toMatchObject({ type: 'sale', cash_account_id: 5, price: '100000', is_taxable: true, buyer_name: 'شركة النقل السريع' })
  })

  it('a blocked date stops the sale; a disposed asset shows its sale and can be cancelled with a reason', async () => {
    const disposed: FixedAsset = { ...asset, status: 'disposed', disposal: { id: 3, number: 'AS-000001', type: 'scrap', disposal_date: '2026-12-13', amount: '0.00', gain_loss: '-116000.00' } }
    vi.spyOn(fixedAssetsService, 'list').mockResolvedValue({ data: [{ ...asset, id: 8, number: 'FA-000002' }, disposed], meta: { current_page: 1, last_page: 1, per_page: 20, total: 2, from: 1, to: 2 }, links: {} } as never)
    vi.spyOn(fixedAssetsService, 'disposalPreview').mockResolvedValue({
      disposal_date: '2026-12-13', cost: '120000.00', accumulated_depreciation: '2000.00', book_value: '118000.00',
      blocked_reason: 'شغّل الإهلاك لحد شهر 2026-11 الأول، عشان القيمة الدفترية تطلع صح.', cash_accounts: [], vat_registered: true, tax_rate: '15.00',
    })
    vi.spyOn(fixedAssetsService, 'get').mockResolvedValue(disposed)
    const cancel = vi.spyOn(fixedAssetsService, 'cancelDisposal').mockResolvedValue({ id: 3 } as FixedAssetDisposal)
    const user = userEvent.setup()
    renderPage(<FixedAssetsPage />, ['fixed-assets.index', 'fixed-assets.dispose', 'fixed-assets.cancel-disposal'])

    const row = (await screen.findByText('FA-000001')).closest('tr') as HTMLElement
    expect(within(row).getByText(/مُكهَّن/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'بيع أو تكهين FA-000001' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'بيع أو تكهين FA-000002' }))
    let dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'تكهين' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('2026-11')
    expect(within(dialog).getByRole('button', { name: 'تسجيل التكهين' })).toBeDisabled()
    await user.click(within(dialog).getByRole('button', { name: 'رجوع' }))

    await user.click(screen.getByRole('button', { name: 'عرض FA-000001' }))
    dialog = await screen.findByRole('dialog')
    const block = await within(dialog).findByTestId('asset-disposal')
    await user.click(within(block).getByRole('button', { name: /إلغاء البيع/ }))
    await user.type(within(block).getByLabelText('سبب الإلغاء'), 'خطأ')
    await user.click(within(block).getByRole('button', { name: 'تأكيد الإلغاء' }))
    await waitFor(() => expect(cancel).toHaveBeenCalledWith(3, 'خطأ'))
  })
})
