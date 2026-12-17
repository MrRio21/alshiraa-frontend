import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import { axiosInstance } from '@/lib/axios'
import { accountsService } from '../../api/accountsService'
import { clientDepositsService } from '../../api/clientDepositsService'
import { paymentVouchersService } from '../../api/paymentVouchersService'
import { payrollService } from '../../api/payrollService'
import { profitDistributionsService } from '../../api/profitDistributionsService'
import { serviceExpensesService } from '../../api/serviceExpensesService'
import { shipmentServicesService } from '../../api/shipmentServicesService'
import type { PaymentVoucher } from '../../types/paymentVoucher.type'
import { PaymentVoucherFormPage } from './PaymentVoucherFormPage'
import { PaymentVouchersListPage } from './PaymentVouchersListPage'
import { pickOption } from '@/test/pickOption'

const voucher: PaymentVoucher = {
  id: 7,
  number: 'PV-000007',
  type: 'carrier_payment',
  voucher_date: '2026-12-10',
  amount: '1000.00',
  cash_account: { id: 11, code: '1001001001001', name_ar: 'الخزينة الرئيسية', name_en: null },
  description: null,
  party: { id: 5, name_ar: 'ناقل الشمال', name_en: null },
  carrier_id: 5,
  supplier_id: null,
  employee_id: null,
  driver_id: null,
  salary_month: null,
  expense_account: null,
  has_attachment: false,
  attachment_name: null,
  journal_entry: { id: 1, entry_number: 'JE-000001', status: 'posted' },
  status: 'active',
  cancelled_at: null,
  created_at: null,
}

function renderAt(path: string, permissions: string[]) {
  seedAuthUser({ roles: ['accounts'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/accounting/payment-vouchers" element={<PaymentVouchersListPage />} />
          <Route path="/accounting/payment-vouchers/new" element={<PaymentVoucherFormPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('payment vouchers', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(paymentVouchersService, 'list').mockResolvedValue({
      data: [voucher],
      meta: { current_page: 1, last_page: 1, per_page: 15, total: 1, from: 1, to: 1 },
    } as never)
    vi.spyOn(paymentVouchersService, 'types').mockResolvedValue(['carrier_payment', 'supplier_payment', 'salary', 'employee_advance', 'driver_settlement', 'general_expense'])
    vi.spyOn(serviceExpensesService, 'parties').mockResolvedValue([{ id: 5, name: 'ناقل الشمال' }])
    vi.spyOn(accountsService, 'options').mockResolvedValue([
      { id: 11, code: '1001001001001', name: '1001001001001 — الخزينة الرئيسية', name_ar: 'الخزينة الرئيسية', name_en: null, kind: 'cash_box' },
    ])
  })

  it('offers only the types the user holds, then renders the chosen type', async () => {
    const user = userEvent.setup()
    renderAt('/accounting/payment-vouchers/new', ['payment-vouchers.index', 'payment-vouchers.carrier-payment', 'payment-vouchers.salary', 'prices.view'])

    await user.click(await screen.findByLabelText(/نوع الصرف/))
    expect(screen.getByRole('option', { name: 'سداد ناقل' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'مرتب ورد سائق' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'مصروف عام' })).not.toBeInTheDocument()

    // Two types only: a short list, no search box.
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    await user.click(screen.getByRole('option', { name: 'سداد ناقل' }))
    expect(await screen.findByLabelText(/الناقل/)).toBeInTheDocument()
    expect(screen.getByLabelText(/نوع الصرف/)).toHaveTextContent('سداد ناقل')
    expect(screen.getByText(/ذمم الناقلين/)).toBeInTheDocument()
  })

  it('spreads a carrier payment over chosen invoices and keeps the rest on account', async () => {
    vi.spyOn(paymentVouchersService, 'openInvoices').mockResolvedValue([
      { id: 21, number: 'PI-000021', invoice_date: '2026-12-01', supplier_invoice_number: null, total: '600.00', paid_amount: '0.00', remaining_amount: '600.00' },
      { id: 22, number: 'PI-000022', invoice_date: '2026-12-02', supplier_invoice_number: null, total: '900.00', paid_amount: '0.00', remaining_amount: '900.00' },
    ])
    const add = vi.spyOn(paymentVouchersService, 'add').mockResolvedValue(voucher)
    const user = userEvent.setup()
    renderAt('/accounting/payment-vouchers/new?type=carrier_payment', ['payment-vouchers.index', 'payment-vouchers.carrier-payment', 'prices.view'])
    await pickOption(user, await screen.findByLabelText(/الناقل/), '5')
    await user.click(await screen.findByLabelText('سداد PI-000021'))
    await user.type(screen.getByLabelText(/^المبلغ/), '1000')
    await pickOption(user, await screen.findByLabelText(/دُفع من/), '11')

    expect(screen.getByTestId('allocation-summary')).toHaveTextContent(formatMoney('400.00'))
    await user.click(screen.getByRole('button', { name: 'المبلغ = مجموع الفواتير المختارة' }))
    expect(screen.getByLabelText(/^المبلغ/)).toHaveValue('600.00')
    expect(screen.queryByRole('button', { name: 'المبلغ = مجموع الفواتير المختارة' })).not.toBeInTheDocument()
    await user.clear(screen.getByLabelText(/^المبلغ/))
    await user.type(screen.getByLabelText(/^المبلغ/), '1000')
    await user.click(screen.getByRole('button', { name: 'حفظ السند' }))

    await waitFor(() => expect(add).toHaveBeenCalled())
    expect(add.mock.calls[0][0]).toMatchObject({
      type: 'carrier_payment',
      carrier_id: 5,
      amount: 1000,
      cash_account_id: 11,
      allocations: [{ purchase_invoice_id: 21, amount: 600 }],
    })
  })

  it('lists vouchers; cancel needs its permission', async () => {
    renderAt('/accounting/payment-vouchers', ['payment-vouchers.index', 'payment-vouchers.carrier-payment', 'prices.view'])

    expect(await screen.findByText('PV-000007')).toBeInTheDocument()
    expect(screen.getByText('ناقل الشمال')).toBeInTheDocument()
    expect(screen.getByLabelText('تعديل PV-000007')).toBeInTheDocument()
    expect(screen.queryByLabelText('إلغاء PV-000007')).not.toBeInTheDocument()
  })

  it('shows the summary of the filtered active vouchers above the list', async () => {
    vi.mocked(paymentVouchersService.list).mockResolvedValue({
      data: [voucher],
      meta: { current_page: 1, last_page: 1, per_page: 15, total: 1, from: 1, to: 1 },
      summary: {
        total_amount: '1500.00',
        active_count: 3,
        by_type: [
          { type: 'carrier_payment', count: 2, amount: '1200.00' },
          { type: 'general_expense', count: 1, amount: '300.00' },
        ],
      },
    } as never)
    renderAt('/accounting/payment-vouchers', ['payment-vouchers.index', 'payment-vouchers.carrier-payment', 'prices.view'])

    const total = await screen.findByTestId('summary-total')
    expect(total).toHaveTextContent('1,500.00')
    expect(screen.getByTestId('summary-count')).toHaveTextContent('3')
    expect(screen.getByTestId('summary-carrier_payment')).toHaveTextContent('1,200.00')
    expect(screen.getByTestId('summary-carrier_payment')).toHaveTextContent('2 سند')
    expect(screen.getByTestId('summary-general_expense')).toHaveTextContent('300.00')
  })

  it('pays an HR advance request for exactly its amount', async () => {
    vi.spyOn(paymentVouchersService, 'payableAdvances').mockResolvedValue([
      { id: 3, number: 'ADV-000003', employee: { id: 9, employee_number: 'EMP-0009', name: 'سعيد' }, amount: '1500.00', installments_count: 3, start_month: '2027-01', request_date: '2026-12-11', reason: null },
    ])
    const add = vi.spyOn(paymentVouchersService, 'add').mockResolvedValue({ ...voucher, type: 'employee_advance' })
    const user = userEvent.setup()
    renderAt('/accounting/payment-vouchers/new?type=employee_advance', ['payment-vouchers.index', 'payment-vouchers.employee-advance', 'prices.view'])

    await user.click(await screen.findByLabelText(/طلب السلفة/))
    await user.click(await screen.findByRole('option', { name: /ADV-000003/ }))
    expect(screen.getByTestId('advance-details')).toHaveTextContent('سعيد')
    expect(screen.getByLabelText(/^المبلغ/)).toHaveValue('1500.00')
    expect(screen.getByLabelText(/^المبلغ/)).toHaveAttribute('readonly')
    await pickOption(user, await screen.findByLabelText(/دُفع من/), '11')
    await user.click(screen.getByRole('button', { name: 'حفظ السند' }))

    await waitFor(() => expect(add).toHaveBeenCalled())
    expect(add.mock.calls[0][0]).toMatchObject({ type: 'employee_advance', employee_advance_id: 3, amount: 1500, cash_account_id: 11 })
  })

  it('computes a salary from HR: breakdown shown, amount read-only, carried installments noted', async () => {
    vi.spyOn(paymentVouchersService, 'parties').mockResolvedValue([{ id: 9, name: 'EMP-0009 — سعيد' }])
    vi.spyOn(payrollService, 'line').mockResolvedValue({
      employee_id: 9, employee_number: 'EMP-0009', name: 'سعيد', driver_id: null, compensation_type: null,
      basic: '3000.00', additions: '500.00', deductions: '200.00', salary: '3300.00', allowance: '0.00',
      advance_due: '700.00', advance_deduction: '500.00', advance_carried: '200.00', net: '2800.00', paid_voucher: null, payable: true,
    })
    const add = vi.spyOn(paymentVouchersService, 'add').mockResolvedValue({ ...voucher, type: 'salary' })
    const user = userEvent.setup()
    renderAt('/accounting/payment-vouchers/new?type=salary', ['payment-vouchers.index', 'payment-vouchers.salary', 'prices.view'])
    await pickOption(user, await screen.findByLabelText(/الموظف/), '9')
    expect(await screen.findByTestId('salary-breakdown')).toHaveTextContent(formatMoney('3300.00'))
    expect(screen.getByTestId('salary-breakdown')).toHaveTextContent(formatMoney('200.00'))
    await waitFor(() => expect(screen.getByLabelText(/^المبلغ/)).toHaveValue('2800.00'))
    expect(screen.getByLabelText(/^المبلغ/)).toHaveAttribute('readonly')
    await pickOption(user, await screen.findByLabelText(/دُفع من/), '11')
    await user.click(screen.getByRole('button', { name: 'حفظ السند' }))
    await waitFor(() => expect(add).toHaveBeenCalled())
    expect(add.mock.calls[0][0]).toMatchObject({ type: 'salary', employee_id: 9, cash_account_id: 11 })
  })

  it('the salary details show the contract, every HR line and the driver allowances not paid yet', async () => {
    vi.spyOn(paymentVouchersService, 'parties').mockResolvedValue([{ id: 9, name: 'DRV-001 — أحمد' }])
    vi.spyOn(payrollService, 'line').mockResolvedValue({
      employee_id: 9, employee_number: 'DRV-001', name: 'أحمد', driver_id: 4, compensation_type: 'salary_and_trip_allowance',
      basic: '1000.00', additions: '150.00', deductions: '40.00', salary: '1110.00', allowance: '200.00',
      advance_due: '0.00', advance_deduction: '0.00', advance_carried: '0.00', net: '1310.00', paid_voucher: null, payable: true,
    })
    const details = vi.spyOn(payrollService, 'lineDetails').mockResolvedValue({
      contract: { id: 3, number: 'CT-3', start_date: '2026-01-01', end_date: null, basic_salary: '1000.00' },
      adjustments: [
        { id: 1, kind: 'addition', title: 'بدل سكن', amount: '150.00', notes: null },
        { id: 2, kind: 'deduction', title: 'غياب', amount: '40.00', notes: null },
      ],
      allowance: {
        balance: '200.00',
        lines: [{ date: '2026-12-03', document: 'فاتورة عميل', number: 'CI-000007', shipment: 'TXN-7', description: null, debit: '0.00', credit: '200.00', balance: '200.00' }],
      },
    })
    const user = userEvent.setup()
    renderAt('/accounting/payment-vouchers/new?type=salary', ['payment-vouchers.index', 'payment-vouchers.salary', 'prices.view'])
    await pickOption(user, await screen.findByLabelText(/الموظف/), '9')

    await user.click(await screen.findByRole('button', { name: 'عرض التفاصيل' }))
    const panel = await screen.findByTestId('payroll-details')
    expect(details).toHaveBeenCalledWith(9, expect.stringMatching(/^\d{4}-\d{2}$/))
    expect(within(panel).getByText('CT-3')).toBeInTheDocument()
    expect(within(panel).getByText(/بدل سكن/)).toBeInTheDocument()
    expect(within(panel).getByText(/غياب/)).toBeInTheDocument()
    expect(within(panel).getByText('CI-000007')).toBeInTheDocument()
    expect(within(panel).getByText('TXN-7')).toBeInTheDocument()
  })

  it('salary and driver allowance are one entry; the switch shows only when allowances are paid on their own', async () => {
    const permissions = ['payment-vouchers.index', 'payment-vouchers.salary', 'payment-vouchers.driver-settlement', 'prices.view']
    vi.spyOn(paymentVouchersService, 'parties').mockResolvedValue([])
    const user = userEvent.setup()
    const { unmount } = renderAt('/accounting/payment-vouchers/new?type=salary', permissions)

    // allowances paid on their own: both offered, one entry, a switch between them
    await user.click(await screen.findByLabelText(/نوع الصرف/))
    expect(screen.queryByRole('option', { name: 'مرتب' })).not.toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'تسوية رد السائق' })).not.toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'مرتب ورد سائق' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.getByRole('button', { name: 'مرتب الشهر' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: 'رد السائق' }))
    expect(await screen.findByLabelText(/السائق/)).toBeInTheDocument()
    unmount()

    // allowances paid with the salary: the server drops the settlement, no switch, no settlement form
    vi.spyOn(paymentVouchersService, 'types').mockResolvedValue(['salary'])
    renderAt('/accounting/payment-vouchers/new?type=driver_settlement', permissions)
    expect(await screen.findByLabelText(/نوع الصرف/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'رد السائق' })).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/^السائق/)).not.toBeInTheDocument()
  })

  it('a general expense offers its own list of everyday expense accounts', async () => {
    const accounts = vi.spyOn(paymentVouchersService, 'expenseAccounts').mockResolvedValue([
      { id: 61, code: '5002007', name: '5002007 — إيجارات', name_ar: 'إيجارات', name_en: 'Rent', kind: 'expense' },
    ])
    const user = userEvent.setup()
    renderAt('/accounting/payment-vouchers/new?type=general_expense', ['payment-vouchers.index', 'payment-vouchers.general-expense', 'prices.view'])

    await user.click(await screen.findByLabelText(/حساب الصرف/))
    expect(await screen.findByRole('option', { name: /إيجارات/ })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: /المرتبات/ })).not.toBeInTheDocument()
    expect(accounts).toHaveBeenCalled()
  })

  it('a shipment service expense and a deposit refund are offered by their own permissions', async () => {
    vi.spyOn(paymentVouchersService, 'types').mockResolvedValue(['general_expense', 'service_expense', 'deposit_refund'])
    const user = userEvent.setup()
    renderAt('/accounting/payment-vouchers/new', ['payment-vouchers.index', 'service-expenses.store', 'payment-vouchers.deposit-refund', 'prices.view'])

    await user.click(await screen.findByLabelText(/نوع الصرف/))
    expect(screen.getByRole('option', { name: 'مصروف خدمة شحنة' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'مصروف عام' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('option', { name: 'رد أمانة عميل' }))
    // The refund is a voucher type now: its own section in this form, not the deposits page.
    expect(await screen.findByLabelText(/^العميل/)).toBeInTheDocument()
  })

  it('a deposit refund shows what may be refunded, refuses more, and saves the client', async () => {
    vi.spyOn(paymentVouchersService, 'types').mockResolvedValue(['deposit_refund'])
    vi.spyOn(accountsService, 'options').mockResolvedValue([
      { id: 11, code: '1001001001001', name: '1001001001001 — الخزينة الرئيسية', name_ar: 'الخزينة الرئيسية', name_en: null, kind: 'cash_box' },
    ])
    const get = axiosInstance.get.bind(axiosInstance)
    vi.spyOn(axiosInstance, 'get').mockImplementation(((url: string, config?: unknown) =>
      url === '/clients/options'
        ? Promise.resolve({ data: [{ id: 5, name: 'تجارة البحر الأحمر' }] })
        : get(url, config as never)) as never)
    vi.spyOn(clientDepositsService, 'balance').mockResolvedValue('300.00')
    const add = vi.spyOn(paymentVouchersService, 'add').mockResolvedValue({ ...voucher, type: 'deposit_refund' })
    const user = userEvent.setup()
    renderAt('/accounting/payment-vouchers/new?type=deposit_refund', ['payment-vouchers.index', 'payment-vouchers.deposit-refund', 'prices.view'])

    await pickOption(user, await screen.findByLabelText(/^العميل/), '5')
    expect(await screen.findByTestId('refund-available')).toHaveTextContent('300.00')
    await user.type(screen.getByLabelText(/^المبلغ/), '500')
    expect(screen.getByTestId('refund-over')).toBeInTheDocument()
    await pickOption(user, await screen.findByLabelText(/دُفع من/), '11')
    await user.click(screen.getByRole('button', { name: 'حفظ السند' }))
    expect(add).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'المبلغ = كامل الرصيد' }))
    await user.click(screen.getByRole('button', { name: 'حفظ السند' }))
    await waitFor(() => expect(add).toHaveBeenCalled())
    expect(add.mock.calls[0][0]).toMatchObject({ type: 'deposit_refund', client_id: 5, amount: 300, cash_account_id: 11 })
  })

  it('a shipment service expense picks the shipment, then its service, and saves on the voucher', async () => {
    vi.spyOn(paymentVouchersService, 'types').mockResolvedValue(['service_expense'])
    vi.spyOn(accountsService, 'options').mockResolvedValue([
      { id: 11, code: '1001001001001', name: '1001001001001 — الخزينة الرئيسية', name_ar: 'الخزينة الرئيسية', name_en: null, kind: 'cash_box' },
      { id: 31, code: '5001004', name: '5001004 — مصروفات الخدمات', name_ar: 'مصروفات الخدمات', name_en: null, kind: 'expense' },
    ])
    vi.spyOn(shipmentServicesService, 'shipments').mockResolvedValue({
      data: [{ id: 4, transaction_number: 'TXN-0004' }],
      meta: { current_page: 1, last_page: 1, per_page: 8, total: 1, from: 1, to: 1 },
    } as never)
    vi.spyOn(shipmentServicesService, 'items').mockResolvedValue([
      { id: 12, shipment_id: 4, service_id: 2, service: { id: 2, code: 'S2', name_ar: 'تخزين', name_en: null }, available_amount: '260.00', trip: null },
      { id: 13, shipment_id: 4, service_id: 3, service: { id: 3, code: 'S3', name_ar: 'تحميل', name_en: null }, available_amount: '50.00', trip: { id: 8, trip_number: 'TRP-0008' } },
    ] as never)
    const add = vi.spyOn(paymentVouchersService, 'add').mockResolvedValue({ ...voucher, type: 'service_expense' })
    const user = userEvent.setup()
    renderAt('/accounting/payment-vouchers/new?type=service_expense', ['payment-vouchers.index', 'service-expenses.store', 'shipment-services.index', 'prices.view'])

    await user.type(await screen.findByPlaceholderText('ابحث برقم الشحنة...'), 'TXN')
    await user.click(await screen.findByRole('button', { name: 'TXN-0004' }))
    await user.click(screen.getByLabelText(/^الخدمة/))
    expect(await screen.findByRole('option', { name: /تخزين/ })).toHaveTextContent(formatMoney('260.00'))
    expect(screen.getByRole('option', { name: /تخزين/ })).toHaveTextContent('على الشحنة')
    expect(screen.getByRole('option', { name: /تحميل/ })).toHaveTextContent('على الرحلة TRP-0008')
    await user.keyboard('{Escape}')
    await pickOption(user, await screen.findByLabelText(/^الخدمة/), '12')
    await pickOption(user, await screen.findByLabelText(/حساب الصرف/), '31')
    await user.type(screen.getByLabelText(/^المبلغ/), '40')
    await pickOption(user, await screen.findByLabelText(/دُفع من/), '11')
    await user.click(screen.getByRole('button', { name: 'حفظ السند' }))

    await waitFor(() => expect(add).toHaveBeenCalled())
    expect(add.mock.calls[0][0]).toMatchObject({ type: 'service_expense', shipment_service_item_id: 12, expense_account_id: 31, amount: 40, cash_account_id: 11 })
  })

  it('a partner withdrawal shows the partner balance, warns above it, and saves the partner account', async () => {
    vi.spyOn(paymentVouchersService, 'types').mockResolvedValue(['partner_withdrawal'])
    vi.spyOn(accountsService, 'options').mockResolvedValue([
      { id: 11, code: '1001001001001', name: '1001001001001 — الخزينة الرئيسية', name_ar: 'الخزينة الرئيسية', name_en: null, kind: 'cash_box' },
    ])
    vi.spyOn(profitDistributionsService, 'summary').mockResolvedValue({ retained_earnings: '0.00', partners: [{ id: 81, code: '3002001', name: 'جاري الشريك أحمد', balance: '500.00' }] })
    const add = vi.spyOn(paymentVouchersService, 'add').mockResolvedValue({ ...voucher, type: 'partner_withdrawal' })
    const user = userEvent.setup()
    renderAt('/accounting/payment-vouchers/new?type=partner_withdrawal', ['payment-vouchers.index', 'payment-vouchers.partner-withdrawal'])
    await pickOption(user, await screen.findByLabelText(/^الشريك/), '81')
    expect(await screen.findByTestId('partner-balance')).toHaveTextContent('500')
    await user.type(screen.getByLabelText(/^المبلغ/), '800')
    expect(screen.getByText(/أكبر من رصيد الشريك/)).toBeInTheDocument()
    await pickOption(user, await screen.findByLabelText(/دُفع من/), '11')
    await user.click(screen.getByRole('button', { name: 'حفظ السند' }))

    await waitFor(() => expect(add).toHaveBeenCalled())
    expect(add.mock.calls[0][0]).toMatchObject({ type: 'partner_withdrawal', partner_account_id: 81, amount: 800, cash_account_id: 11 })
  })
})
