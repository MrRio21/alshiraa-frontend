import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { pickOption } from '@/test/pickOption'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { generalReceiptsService } from '../../api/generalReceiptsService'
import type { GeneralReceipt, GeneralReceiptOptions } from '../../types/generalReceipt.type'
import { ClientReceiptFormPage } from '../receipts/ClientReceiptFormPage'
import { ClientReceiptsListPage } from '../receipts/ClientReceiptsListPage'
import { LegacyGeneralReceiptsRedirect } from '../receipts/LegacyReceiptRedirects'

vi.mock('@/features/clients/components/ClientSelect', () => ({ ClientSelect: () => <div>client-select</div> }))

const OPTIONS: GeneralReceiptOptions = {
  cash_accounts: [{ id: 5, code: '1001001001001', name: 'الخزينة الرئيسية', kind: 'cash_box', balance: '1000.00' }],
  revenue_accounts: [{ id: 40, code: '4003', name: 'إيرادات أخرى', kind: 'general' }],
  partner_accounts: [{ id: 30, code: '3002001', name: 'جاري الشريك أحمد', kind: 'partner_current' }],
  vat_registered: true,
  tax_rate: '15.00',
}

const receipt: GeneralReceipt = {
  id: 1, number: 'GR-000001', type: 'other_income', receipt_date: '2026-12-14',
  cash_account: { id: 5, code: '1001001001001', name_ar: 'الخزينة الرئيسية', name_en: null },
  credit_account: { id: 40, code: '4003', name_ar: 'إيرادات أخرى', name_en: null },
  payer_name: 'مشتري الخردة', is_taxable: true, subtotal: '1000.00', tax_rate: '15.00', tax_amount: '150.00', amount: '1150.00',
  reference: null, description: null, has_attachment: false, attachment_name: null,
  status: 'active', cancel_reason: null, cancelled_at: null, created_at: null,
}

const page = (items: GeneralReceipt[]) => ({
  data: items,
  meta: { current_page: 1, last_page: 1, per_page: 20, total: items.length, from: 1, to: items.length },
  links: { first: null, last: null, prev: null, next: null },
})

function renderAt(path: string, permissions: string[]) {
  seedAuthUser({ roles: ['accounts'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/accounting/general-receipts" element={<LegacyGeneralReceiptsRedirect />} />
          <Route path="/accounting/client-receipts" element={<ClientReceiptsListPage />} />
          <Route path="/accounting/client-receipts/new" element={<ClientReceiptFormPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('general receipts', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(generalReceiptsService, 'options').mockResolvedValue(OPTIONS)
  })

  it('records taxable other income, showing the VAT and the total', async () => {
    vi.spyOn(generalReceiptsService, 'list').mockResolvedValue(page([]) as never)
    const add = vi.spyOn(generalReceiptsService, 'add').mockResolvedValue(receipt)
    const user = userEvent.setup()
    // the old «إيراد آخر» link opens «سند قبض جديد» on that type, the only one allowed
    renderAt('/accounting/general-receipts?new=other_income', ['general-receipts.index', 'general-receipts.other-income'])

    const dialog = await screen.findByTestId('general-receipt-form')
    expect(screen.queryByRole('radio', { name: 'إيداع شريك' })).not.toBeInTheDocument()
    await within(dialog).findByLabelText('استُلم في')
    await pickOption(user, within(dialog).getByLabelText('استُلم في'), '5')
    await pickOption(user, within(dialog).getByLabelText('حساب الإيراد'), '40')
    await user.click(within(dialog).getByLabelText(/خاضع للضريبة/))
    await user.type(within(dialog).getByLabelText('المبلغ قبل الضريبة'), '1000')
    expect(within(dialog).getByTestId('gr-total')).toHaveTextContent('150')
    expect(within(dialog).getByTestId('gr-total')).toHaveTextContent('1,150')
    await user.click(within(dialog).getByRole('button', { name: 'تسجيل السند' }))
    await waitFor(() => expect(add).toHaveBeenCalledWith(expect.objectContaining({
      type: 'other_income', cash_account_id: 5, credit_account_id: 40, amount: '1000', is_taxable: true,
    })))
  })

  it('shows the summary of the filtered active receipts above the list', async () => {
    vi.spyOn(generalReceiptsService, 'list').mockResolvedValue({
      ...page([receipt]),
      summary: { active_count: 3, other_income: '1400.00', partner_deposit: '5000.00', tax_amount: '150.00' },
    } as never)
    renderAt('/accounting/client-receipts?tab=general', ['general-receipts.index'])

    expect(await screen.findByTestId('summary-other_income')).toHaveTextContent('1,400.00')
    expect(screen.getByTestId('summary-partner_deposit')).toHaveTextContent('5,000.00')
    expect(screen.getByTestId('summary-tax')).toHaveTextContent('150.00')
    expect(screen.getByTestId('summary-count')).toHaveTextContent('3')
  })

  it('cancels with a reason only, and hides cancel without its permission', async () => {
    vi.spyOn(generalReceiptsService, 'list').mockResolvedValue(page([receipt]) as never)
    const cancel = vi.spyOn(generalReceiptsService, 'cancel').mockResolvedValue({ ...receipt, status: 'cancelled' })
    const user = userEvent.setup()
    renderAt('/accounting/client-receipts?tab=general', ['general-receipts.index', 'general-receipts.cancel'])

    await user.click(await screen.findByRole('button', { name: 'إلغاء GR-000001' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('button', { name: 'تأكيد الإلغاء' })).toBeDisabled()
    await user.type(within(dialog).getByLabelText('سبب الإلغاء'), 'مبلغ غلط')
    await user.click(within(dialog).getByRole('button', { name: 'تأكيد الإلغاء' }))
    await waitFor(() => expect(cancel).toHaveBeenCalledWith(1, 'مبلغ غلط'))
  })

  it('«سند قبض جديد» offers a partner deposit, which credits the partner without VAT', async () => {
    const add = vi.spyOn(generalReceiptsService, 'add').mockResolvedValue({ ...receipt, type: 'partner_deposit' })
    const user = userEvent.setup()
    renderAt('/accounting/client-receipts/new', ['client-receipts.store', 'general-receipts.partner-deposit'])

    const choice = await screen.findByRole('radiogroup', { name: 'نوع السند' })
    expect(within(choice).getByRole('radio', { name: 'تحصيل فواتير عميل' })).toHaveAttribute('aria-checked', 'true')
    expect(within(choice).queryByRole('radio', { name: 'إيراد آخر' })).not.toBeInTheDocument()
    await user.click(within(choice).getByRole('radio', { name: 'إيداع شريك' }))

    const form = await screen.findByTestId('general-receipt-form')
    await within(form).findByLabelText('جاري الشريك')
    expect(within(form).queryByLabelText(/خاضع للضريبة/)).not.toBeInTheDocument()
    await pickOption(user, within(form).getByLabelText('استُلم في'), '5')
    await pickOption(user, within(form).getByLabelText('جاري الشريك'), '30')
    await user.type(within(form).getByLabelText('المبلغ'), '5000')
    await user.click(within(form).getByRole('button', { name: 'تسجيل السند' }))
    await waitFor(() => expect(add).toHaveBeenCalledWith(expect.objectContaining({
      type: 'partner_deposit', credit_account_id: 30, amount: '5000', is_taxable: false,
    })))
  })

  it('the general receipts are a tab of the receipts page; the old link lands on it', async () => {
    vi.spyOn(generalReceiptsService, 'list').mockResolvedValue(page([receipt]) as never)
    renderAt('/accounting/general-receipts', ['client-receipts.index', 'general-receipts.index', 'general-receipts.other-income'])

    expect(await screen.findByText('GR-000001')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /سندات القبض العامة/ })).toHaveAttribute('aria-selected', 'true')
    // made from «سند قبض جديد» only: the tab has no buttons of its own
    expect(screen.queryByRole('button', { name: 'إيراد آخر' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /سند قبض جديد/ })).toBeInTheDocument()
  })
})
