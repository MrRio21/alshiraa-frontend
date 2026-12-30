import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { cashTransfersService, yardTransfersService } from '../../api/cashTransfersService'
import { yardDepositsService } from '../../api/clientDepositsService'
import { clientReceiptsService, yardReceiptsService } from '../../api/clientReceiptsService'
import { paymentVouchersService, yardVouchersService } from '../../api/paymentVouchersService'
import { yardPurchasesService } from '../../api/purchaseInvoicesService'
import { yardAccountingService } from '../../api/yardAccountingService'
import type { ClientReceipt } from '../../types/clientReceipt.type'
import { ClientReceiptFormPage } from '../receipts/ClientReceiptFormPage'
import { ClientReceiptsListPage } from '../receipts/ClientReceiptsListPage'
import { CashTransfersPage } from '../transfers/CashTransfersPage'
import { PurchaseInvoiceFormPage } from '../purchases/PurchaseInvoiceFormPage'
import { YardVoucherFormPage } from './YardVoucherFormPage'

vi.mock('@/lib/resourceOptions', () => ({ useResourceOptions: () => ({ data: [{ id: 7, name: 'عميل الساحة' }], isLoading: false }) }))

const yard = { id: 3, name_ar: 'ساحة جدة', name_en: null }
const account = (id: number, name: string, kind: string) => ({ id, code: String(id), name, name_ar: name, name_en: null, kind }) as never
const page = (data: unknown[], summary: unknown = null) => ({ data, meta: { current_page: 1, last_page: 1, per_page: 15, total: data.length, from: 1, to: data.length }, links: {}, summary }) as never
const receipt: ClientReceipt = {
  id: 1, number: 'RV-000001', status: 'active', client_id: 7, client: { id: 7, code: 'C7', name_ar: 'عميل الساحة', name_en: null }, yard,
  receipt_date: '2026-12-20', amount: '100.00', source: 'cash', cash_account: null, description: null, has_attachment: false, attachment_name: null,
  allocations_count: 1, cancelled_at: null, created_at: null, issued_with_invoice: false,
}
const ALL = [
  'yard-receipts.index', 'yard-receipts.store', 'yard-receipts.update', 'yard-receipts.cancel', 'yard-deposits.index', 'yard-deposits.store',
  'yard-vouchers.index', 'yard-vouchers.general-expense', 'yard-vouchers.supplier-payment', 'yard-vouchers.deposit-refund',
  'yard-purchases.index', 'yard-purchases.store', 'yard-transfers.index', 'yard-transfers.store',
]

function renderAt(path: string, permissions = ALL) {
  seedAuthUser({ roles: ['yard-accountant'], permissions })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/accounting/yard-receipts" element={<ClientReceiptsListPage side="yards" />} />
          <Route path="/accounting/yard-receipts/new" element={<ClientReceiptFormPage side="yards" />} />
          <Route path="/accounting/yard-vouchers/new" element={<YardVoucherFormPage />} />
          <Route path="/accounting/yard-purchases/new" element={<PurchaseInvoiceFormPage side="yards" />} />
          <Route path="/accounting/yard-transfers" element={<CashTransfersPage side="yards" />} />
          <Route path="*" element={<p>تم</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

async function pick(user: ReturnType<typeof userEvent.setup>, label: RegExp, option: RegExp) {
  await user.click(await screen.findByLabelText(label))
  await user.click(await screen.findByRole('option', { name: option }))
}

describe('yard accounts screens', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(yardAccountingService, 'options').mockResolvedValue({
      yards: [yard], cash_accounts: [account(9, 'خزنة الساحة', 'cash_box')], expense_accounts: [account(20, 'إيجار', 'expense')],
      suppliers: [{ id: 5, name_ar: 'مورد معدات', name_en: null }], purchase_tax_rate: 15, vat_registered: true,
    })
  })

  it('collects a credit invoice from its page, in its yard, without asking transport', async () => {
    const user = userEvent.setup()
    const transport = vi.spyOn(clientReceiptsService, 'openInvoices')
    const open = vi.spyOn(yardReceiptsService, 'openInvoices').mockResolvedValue({
      deposit_balance: '0.00',
      invoices: [{ id: 5, number: 'CI-000005', invoice_date: '2026-12-12', shipment: null, balance_total: '345.00', collected_amount: '0.00', remaining_amount: '345.00' }],
    })
    const add = vi.spyOn(yardReceiptsService, 'add').mockResolvedValue(receipt)
    renderAt('/accounting/yard-receipts/new?client_id=7&invoice_id=5&yard_id=3')

    expect(await screen.findByLabelText('المبلغ على CI-000005')).toHaveValue('345.00')
    expect(open).toHaveBeenCalledWith(7, null, 3)
    await pick(user, /الخزينة \/ البنك/, /خزنة الساحة/)
    await user.click(screen.getByRole('button', { name: /حفظ السند/ }))
    await waitFor(() => expect(add).toHaveBeenCalled())
    expect(add.mock.calls[0][0]).toMatchObject({ yard_id: 3, client_id: 7, cash_account_id: 9, allocations: [{ client_invoice_id: 5, amount: 345 }] })
    expect(transport).not.toHaveBeenCalled()
  })

  it('the payment of a cash invoice is cancelled from the list, not edited', async () => {
    vi.spyOn(yardReceiptsService, 'list').mockResolvedValue(page([receipt, { ...receipt, id: 2, number: 'RV-000002', issued_with_invoice: true }]))
    renderAt('/accounting/yard-receipts')

    expect(await screen.findByRole('button', { name: 'إلغاء RV-000001' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'تعديل RV-000001' })).toHaveAttribute('href', '/accounting/yard-receipts/1/edit')
    expect(screen.getByRole('button', { name: 'إلغاء RV-000002' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'تعديل RV-000002' })).not.toBeInTheDocument()
    expect(screen.getAllByText('ساحة جدة')).toHaveLength(2)
    expect(screen.queryByRole('tab', { name: /العامة/ })).not.toBeInTheDocument()
  })

  it('offers the treasuries of the chosen yard, and those of every yard', async () => {
    const user = userEvent.setup()
    vi.spyOn(yardAccountingService, 'options').mockResolvedValue({
      yards: [yard, { id: 4, name_ar: 'ساحة الدمام', name_en: null }], expense_accounts: [], suppliers: [], purchase_tax_rate: 15, vat_registered: true,
      cash_accounts: [{ id: 9, name: 'خزنة جدة', yard_ids: [3] }, { id: 10, name: 'خزنة الدمام', yard_ids: [4] }, { id: 11, name: 'بنك مشترك', yard_ids: [] }] as never,
    })
    renderAt('/accounting/yard-receipts/new?kind=deposit&yard_id=3')

    await user.click(await screen.findByLabelText(/استُلم في/))
    expect(await screen.findByRole('option', { name: /خزنة جدة/ })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /بنك مشترك/ })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: /خزنة الدمام/ })).not.toBeInTheDocument()
    await user.click(screen.getByRole('option', { name: /خزنة جدة/ }))
    await pick(user, /^الساحة/, /ساحة الدمام/)
    await waitFor(() => expect(screen.getByLabelText(/استُلم في/)).not.toHaveTextContent('خزنة جدة'))
  })

  it('takes a deposit in the yard', async () => {
    const user = userEvent.setup()
    vi.spyOn(yardDepositsService, 'balance').mockResolvedValue('50.00')
    const add = vi.spyOn(yardDepositsService, 'add').mockResolvedValue({} as never)
    renderAt('/accounting/yard-receipts/new?kind=deposit')

    await pick(user, /العميل/, /عميل الساحة/)
    expect(await screen.findByTestId('deposit-balance')).toHaveTextContent('50.00')
    await user.type(screen.getByLabelText(/^المبلغ/), '200')
    await pick(user, /استُلم في/, /خزنة الساحة/)
    await user.click(screen.getByRole('button', { name: /حفظ السند/ }))
    await waitFor(() => expect(add).toHaveBeenCalled())
    expect(add.mock.calls[0][1]).toMatchObject({ yard_id: 3, client_id: 7, amount: 200, cash_account_id: 9 })
  })

  it('pays an expense, and a supplier from the yard’s own invoices', async () => {
    const user = userEvent.setup()
    const transport = vi.spyOn(paymentVouchersService, 'openInvoices')
    vi.spyOn(yardVouchersService, 'advances').mockResolvedValue([])
    const open = vi.spyOn(yardVouchersService, 'openInvoices').mockResolvedValue([])
    const add = vi.spyOn(yardVouchersService, 'add').mockResolvedValue({} as never)
    renderAt('/accounting/yard-vouchers/new')

    await user.click(await screen.findByRole('radio', { name: /سداد مورد/ }))
    await pick(user, /المورد العمومي/, /مورد معدات/)
    await waitFor(() => expect(open).toHaveBeenCalledWith(3, 5, null))
    expect(transport).not.toHaveBeenCalled()

    await user.click(screen.getByRole('radio', { name: /مصروف عام/ }))
    await pick(user, /حساب الصرف/, /إيجار/)
    await user.type(screen.getByLabelText(/^المبلغ/), '80')
    await pick(user, /دُفع من/, /خزنة الساحة/)
    await user.click(screen.getByRole('button', { name: /حفظ السند/ }))
    await waitFor(() => expect(add).toHaveBeenCalled())
    expect(add.mock.calls[0][0]).toMatchObject({ type: 'general_expense', yard_id: 3, amount: 80, expense_account_id: 20, cash_account_id: 9 })
  })

  it('pays the advance of one of the yard’s employees at its own amount; salaries are not entered here', async () => {
    const user = userEvent.setup()
    const transport = vi.spyOn(paymentVouchersService, 'payableAdvances')
    const requests = vi.spyOn(yardVouchersService, 'payableAdvances').mockResolvedValue([
      { id: 8, number: 'ADV-8', employee: { id: 4, employee_number: 'E4', name: 'سالم' }, amount: '600.00', installments_count: 2, start_month: '2026-12', request_date: null, reason: null },
    ])
    const add = vi.spyOn(yardVouchersService, 'add').mockResolvedValue({} as never)
    renderAt('/accounting/yard-vouchers/new', ['yard-vouchers.general-expense', 'yard-vouchers.employee-advance', 'yard-vouchers.salary'])

    expect(await screen.findAllByRole('radio')).toHaveLength(2)
    await user.click(screen.getByRole('radio', { name: /صرف سلفة/ }))
    await pick(user, /طلب السلفة/, /سالم/)
    expect(requests).toHaveBeenCalledWith(3)
    expect(transport).not.toHaveBeenCalled()
    expect(screen.getByLabelText(/^المبلغ/)).toBeDisabled()
    await pick(user, /دُفع من/, /خزنة الساحة/)
    await user.click(screen.getByRole('button', { name: /حفظ السند/ }))
    await waitFor(() => expect(add).toHaveBeenCalled())
    expect(add.mock.calls[0][0]).toMatchObject({ type: 'employee_advance', yard_id: 3, employee_advance_id: 8, amount: 600, cash_account_id: 9 })
  })

  it('offers only the voucher types the user holds', async () => {
    renderAt('/accounting/yard-vouchers/new?type=deposit_refund', ['yard-vouchers.general-expense'])

    expect(await screen.findByLabelText(/حساب الصرف/)).toBeInTheDocument()
    expect(screen.queryByRole('radiogroup', { name: 'نوع الصرف' })).not.toBeInTheDocument()
  })

  it('records a supplier invoice with VAT and no transport links', async () => {
    const user = userEvent.setup()
    vi.spyOn(yardPurchasesService, 'paymentTerms').mockResolvedValue({ days: 30, source: 'supplier' })
    const add = vi.spyOn(yardPurchasesService, 'add').mockResolvedValue({} as never)
    renderAt('/accounting/yard-purchases/new')

    await pick(user, /المورد العمومي/, /مورد معدات/)
    await user.type(screen.getByLabelText('الوصف'), 'إيجار رافعة')
    await user.type(screen.getByLabelText('سعر الوحدة'), '1000')
    await user.click(document.getElementById('pi-line-account-0') as HTMLElement)
    await user.click(await screen.findByRole('option', { name: /إيجار/ }))
    expect(screen.getByTestId('pi-total')).toHaveTextContent('1,150.00')
    expect(screen.queryByText(/المركبة/)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /حفظ الفاتورة/ }))
    await waitFor(() => expect(add).toHaveBeenCalled())
    expect(add.mock.calls[0][0]).toMatchObject({ yard_id: 3, party_id: 5, payment_method: 'credit', lines: [{ description: 'إيجار رافعة', unit_price: 1000, expense_account_id: 20 }] })
  })

  it('transfers between the yards’ accounts only', async () => {
    const user = userEvent.setup()
    const transport = vi.spyOn(cashTransfersService, 'accounts')
    vi.spyOn(yardTransfersService, 'list').mockResolvedValue(page([]))
    vi.spyOn(yardTransfersService, 'accounts').mockResolvedValue([
      { id: 9, code: '9', name: 'خزنة الساحة', kind: 'cash_box', balance: '500.00' },
      { id: 10, code: '10', name: 'بنك الساحات', kind: 'bank', balance: '0.00' },
    ])
    const add = vi.spyOn(yardTransfersService, 'add').mockResolvedValue({} as never)
    renderAt('/accounting/yard-transfers')

    await user.click(await screen.findByRole('button', { name: /تحويل جديد/ }))
    await pick(user, /من حساب/, /خزنة الساحة/)
    await pick(user, /إلى حساب/, /بنك الساحات/)
    await user.type(screen.getByLabelText('المبلغ'), '100')
    await user.click(screen.getByRole('button', { name: /تسجيل التحويل/ }))
    await waitFor(() => expect(add).toHaveBeenCalled())
    expect(add.mock.calls[0][0]).toMatchObject({ yard_id: 3, from_account_id: 9, to_account_id: 10, amount: '100' })
    expect(transport).not.toHaveBeenCalled()
  })
})
