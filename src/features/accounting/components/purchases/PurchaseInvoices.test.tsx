import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { pickOption } from '@/test/pickOption'
import { purchaseInvoicesService } from '../../api/purchaseInvoicesService'
import { serviceExpensesService } from '../../api/serviceExpensesService'
import { fixedAssetsService } from '../../api/fixedAssetsService'
import { paymentVouchersService } from '../../api/paymentVouchersService'
import type { BillableTrip, PurchaseInvoice } from '../../types/purchaseInvoice.type'
import { PurchaseInvoicesListPage } from './PurchaseInvoicesListPage'
import { PurchaseInvoiceFormPage } from './PurchaseInvoiceFormPage'
import { PurchaseInvoiceDetailPage } from './PurchaseInvoiceDetailPage'

const invoice: PurchaseInvoice = {
  id: 3,
  number: 'PI-000004',
  party_type: 'carrier',
  party_id: 5,
  party: { id: 5, name_ar: 'ناقل الشمال', name_en: null },
  invoice_date: '2026-12-10',
  due_date: '2026-12-10',
  payment_method: 'credit',
  cash_account: null,
  supplier_invoice_number: 'INV-9',
  supplier_invoice_date: null,
  taxable: false,
  tax_rate: '0.00',
  subtotal: '1500.00',
  tax_amount: '0.00',
  total: '1500.00',
  balance_subtotal: '1500.00',
  balance_total: '1500.00',
  paid_amount: '0.00',
  remaining_amount: '1500.00',
  payment_status: 'unpaid',
  description: null,
  lines_count: 2,
  journal_entry: { id: 1, entry_number: 'JE-000001', status: 'posted' },
  status: 'active',
  cancelled_at: null,
  created_at: '',
}

function trip(id: number, cost: string, current: string | null = null): BillableTrip {
  return {
    id,
    trip_number: `TRP-${id}`,
    status: 'completed',
    date: '2026-12-09',
    transport_order_id: 1,
    order_number: 'TO-1',
    shipment: { id: id * 10, transaction_number: `GST${id}`, client: { id: 1, name_ar: 'عميل', name_en: null } },
    from: 'جدة',
    to: 'الرياض',
    vehicle: 'ABC',
    driver: null,
    stored_cost: cost,
    current_cost: current ?? cost,
    cost_changed: current !== null && current !== cost,
  }
}

function renderAt(path: string, permissions: string[]) {
  seedAuthUser({ roles: ['accounts'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/accounting/purchase-invoices" element={<PurchaseInvoicesListPage />} />
          <Route path="/accounting/purchase-invoices/new" element={<PurchaseInvoiceFormPage />} />
          <Route path="/accounting/purchase-invoices/:invoiceId" element={<PurchaseInvoiceDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

const ALL = ['purchase-invoices.index', 'purchase-invoices.store', 'purchase-invoices.notes', 'purchase-invoices.cancel', 'prices.view']

describe('purchase invoices', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(purchaseInvoicesService, 'list').mockResolvedValue({
      data: [invoice],
      meta: { current_page: 1, last_page: 1, per_page: 15, total: 1, from: 1, to: 1 },
    } as never)
    vi.spyOn(serviceExpensesService, 'parties').mockResolvedValue([{ id: 5, name: 'ناقل الشمال' }])
    vi.spyOn(serviceExpensesService, 'taxSettings').mockResolvedValue({ purchase_tax_rate: 15, vat_registered: true })
  })

  it('lists invoices with a view link and no edit', async () => {
    renderAt('/accounting/purchase-invoices', ALL)

    expect(await screen.findByText('PI-000004')).toBeInTheDocument()
    expect(screen.getByLabelText('عرض PI-000004')).toBeInTheDocument()
    expect(screen.queryByLabelText('تعديل PI-000004')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /فاتورة ناقل/ })).toBeInTheDocument()
  })

  it('shows the summary of the filtered active invoices above the list', async () => {
    vi.spyOn(purchaseInvoicesService, 'list').mockResolvedValue({
      data: [invoice],
      meta: { current_page: 1, last_page: 1, per_page: 15, total: 1, from: 1, to: 1 },
      summary: { active_count: 2, balance_total: '900.00', paid: '550.00', remaining: '350.00' },
    } as never)
    renderAt('/accounting/purchase-invoices', ALL)

    expect(await screen.findByTestId('summary-balance')).toHaveTextContent('900.00')
    expect(screen.getByTestId('summary-paid')).toHaveTextContent('550.00')
    expect(screen.getByTestId('summary-remaining')).toHaveTextContent('350.00')
    expect(screen.getByTestId('summary-count')).toHaveTextContent('2')
  })

  it('picks all carrier trips across shipments and chooses the current contract price', async () => {
    vi.spyOn(purchaseInvoicesService, 'billableTrips').mockResolvedValue([trip(1, '1000.00', '1100.00'), trip(2, '500.00')])
    const add = vi.spyOn(purchaseInvoicesService, 'add').mockResolvedValue(invoice)
    const user = userEvent.setup()
    renderAt('/accounting/purchase-invoices/new?party=carrier', ALL)

    await waitFor(() => expect(screen.getByLabelText(/الناقل/)).not.toBeDisabled())
    await pickOption(user, screen.getByLabelText(/الناقل/), '5')
    await user.click(screen.getByRole('button', { name: /اختيار الرحلات/ }))
    const dialog = await screen.findByRole('dialog')
    await user.click(await within(dialog).findByLabelText('تحديد الكل'))
    await user.click(within(dialog).getByRole('button', { name: 'إضافة الرحلات' }))

    expect(screen.getByText('TRP-1')).toBeInTheDocument()
    expect(screen.getByText('TRP-2')).toBeInTheDocument()
    await user.click(screen.getByLabelText('الجديد'))
    await user.click(screen.getByLabelText(/خاضعة للضريبة/))
    await user.click(screen.getByRole('button', { name: 'حفظ الفاتورة' }))

    await waitFor(() => expect(add).toHaveBeenCalled())
    expect(add.mock.calls[0][0]).toMatchObject({
      party_type: 'carrier',
      party_id: 5,
      taxable: false,
      lines: [
        { transport_trip_id: 1, use_current_price: true, unit_price: null },
        { transport_trip_id: 2, use_current_price: false, unit_price: null },
      ],
    })
  })

  it('the payment method is a two-way switch: paid now asks for the cash account, on credit for the due date', async () => {
    const user = userEvent.setup()
    renderAt('/accounting/purchase-invoices/new?party=carrier', ALL)

    const credit = await screen.findByRole('radio', { name: 'آجل (ذمم)' })
    expect(credit).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByLabelText('تاريخ الاستحقاق')).toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: 'مدفوعة فوراً' }))
    expect(screen.getByRole('radio', { name: 'مدفوعة فوراً' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.queryByLabelText('تاريخ الاستحقاق')).not.toBeInTheDocument()
    expect(screen.getByLabelText(/دُفعت من/)).toBeInTheDocument()
  })

  it('suggests the due date from the carrier contract terms and sends it', async () => {
    vi.spyOn(purchaseInvoicesService, 'paymentTerms').mockResolvedValue({ days: 30, source: 'contract' })
    vi.spyOn(purchaseInvoicesService, 'billableTrips').mockResolvedValue([trip(1, '1000.00')])
    const add = vi.spyOn(purchaseInvoicesService, 'add').mockResolvedValue(invoice)
    const user = userEvent.setup()
    renderAt('/accounting/purchase-invoices/new?party=carrier', ALL)

    await waitFor(() => expect(screen.getByLabelText(/الناقل/)).not.toBeDisabled())
    await pickOption(user, screen.getByLabelText(/الناقل/), '5')
    fireEvent.change(screen.getByLabelText(/تاريخ الفاتورة/), { target: { value: '2026-12-10' } })
    expect(await screen.findByTestId('pi-due-source')).toHaveTextContent('مدة السداد من عقد الناقل: 30')
    expect(screen.getByLabelText('تاريخ الاستحقاق')).toHaveValue('09/01/2027')

    await user.click(screen.getByRole('button', { name: /اختيار الرحلات/ }))
    const dialog = await screen.findByRole('dialog')
    await user.click(await within(dialog).findByLabelText('تحديد الكل'))
    await user.click(within(dialog).getByRole('button', { name: 'إضافة الرحلات' }))
    await user.click(screen.getByRole('button', { name: 'حفظ الفاتورة' }))

    await waitFor(() => expect(add).toHaveBeenCalled())
    expect(add.mock.calls[0][0]).toMatchObject({ payment_method: 'credit', due_date: '2027-01-09' })
  })

  it('a supplier line can buy a fixed asset: no expense account, the asset category and life go with it', async () => {
    vi.spyOn(fixedAssetsService, 'categories').mockResolvedValue([
      { id: 1, name_ar: 'السيارات', name_en: 'Vehicles', useful_life_months: 60, is_active: true, asset_account: null, accumulated_account: null },
    ])
    const add = vi.spyOn(purchaseInvoicesService, 'add').mockResolvedValue(invoice)
    const user = userEvent.setup()
    renderAt('/accounting/purchase-invoices/new?party=supplier', [...ALL, 'fixed-assets.index'])

    await waitFor(() => expect(screen.getByLabelText(/المورد العمومي/)).not.toBeDisabled())
    await pickOption(user, screen.getByLabelText(/المورد العمومي/), '5')
    await user.type(screen.getByLabelText('الوصف'), 'شاحنة')
    fireEvent.change(screen.getByLabelText('سعر الوحدة'), { target: { value: '120000' } })
    await user.click(await screen.findByLabelText(/هذا البند أصل ثابت/))
    await user.type(screen.getByLabelText('العمر الإنتاجي (بالأشهر) 1'), '48')
    await user.click(screen.getByRole('button', { name: 'حفظ الفاتورة' }))

    await waitFor(() => expect(add).toHaveBeenCalled())
    expect(add.mock.calls[0][0].lines[0]).toMatchObject({
      description: 'شاحنة',
      expense_account_id: null,
      asset: { fixed_asset_category_id: 1, name: 'شاحنة', useful_life_months: 48 },
    })
  })

  it('applies money paid on account to the invoice, up to what it owes', async () => {
    vi.spyOn(purchaseInvoicesService, 'get').mockResolvedValue({ ...invoice, lines: [], invoice_notes: [] })
    const advances = vi.spyOn(paymentVouchersService, 'advances').mockResolvedValue([
      { id: 40, number: 'PV-000040', voucher_date: '2026-12-01', amount: '2000.00', unallocated: '2000.00' },
    ])
    const allocate = vi.spyOn(paymentVouchersService, 'allocate').mockResolvedValue({} as never)
    const user = userEvent.setup()
    renderAt('/accounting/purchase-invoices/3', [...ALL, 'payment-vouchers.carrier-payment'])

    const section = await screen.findByTestId('party-advances')
    expect(advances).toHaveBeenCalledWith('carrier', 5)
    expect(await within(section).findByLabelText('المبلغ المخصوم من PV-000040')).toHaveValue('1500.00')
    await user.click(within(section).getByRole('button', { name: 'خصم من الفاتورة' }))

    await waitFor(() => expect(allocate).toHaveBeenCalledWith(40, { purchase_invoice_id: 3, amount: 1500 }))
  })

  it('shows no advances without the carrier payment permission', async () => {
    vi.spyOn(purchaseInvoicesService, 'get').mockResolvedValue({ ...invoice, lines: [], invoice_notes: [] })
    const advances = vi.spyOn(paymentVouchersService, 'advances').mockResolvedValue([])
    renderAt('/accounting/purchase-invoices/3', ALL)

    expect(await screen.findByText('INV-9')).toBeInTheDocument()
    expect(advances).not.toHaveBeenCalled()
    expect(screen.queryByTestId('party-advances')).not.toBeInTheDocument()
  })

  it('issues a reduction note by the new unit price of a line from the invoice page', async () => {
    const detailed: PurchaseInvoice = {
      ...invoice,
      lines: [
        { id: 11, description: 'رحلة 1', quantity: '1.00', unit_price: '1000.00', total: '1000.00', contract_cost: '1000.00', expense_account: null, shipment: null, transport_trip_id: 1, trip_number: 'TRP-1', vehicle: null },
        { id: 12, description: 'رحلة 2', quantity: '1.00', unit_price: '500.00', total: '500.00', contract_cost: '500.00', expense_account: null, shipment: null, transport_trip_id: 2, trip_number: 'TRP-2', vehicle: null },
      ],
      invoice_notes: [],
    }
    vi.spyOn(purchaseInvoicesService, 'get').mockResolvedValue(detailed)
    const addNote = vi.spyOn(purchaseInvoicesService, 'addNote').mockResolvedValue(detailed)
    const user = userEvent.setup()
    renderAt('/accounting/purchase-invoices/3', ALL)

    await user.click(await screen.findByRole('button', { name: 'إشعار تخفيض' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('سعر الوحدة الجديد 2'), '400')
    await user.type(within(dialog).getByLabelText(/السبب/), 'خصم من الناقل')
    await user.click(within(dialog).getByRole('button', { name: 'إصدار الإشعار' }))

    await waitFor(() => expect(addNote).toHaveBeenCalled())
    expect(addNote.mock.calls[0]).toEqual([3, expect.objectContaining({ type: 'reduction', reason: 'خصم من الناقل', lines: [{ line_id: 12, unit_price: '400' }] })])
    expect(screen.queryByRole('button', { name: /تعديل/ })).not.toBeInTheDocument()
  })

  it('edits only the data outside the entry, with its own permission', async () => {
    vi.spyOn(purchaseInvoicesService, 'get').mockResolvedValue({ ...invoice, lines: [], invoice_notes: [] })
    const update = vi.spyOn(purchaseInvoicesService, 'updateDetails').mockResolvedValue(invoice)
    const user = userEvent.setup()
    renderAt('/accounting/purchase-invoices/3', [...ALL, 'purchase-invoices.edit-details'])

    await user.click(await screen.findByRole('button', { name: 'تعديل البيانات' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).queryByLabelText(/المبلغ/)).not.toBeInTheDocument()
    const number = within(dialog).getByLabelText('رقم فاتورة المورد')
    await user.clear(number)
    await user.type(number, 'INV-10')
    fireEvent.change(within(dialog).getByLabelText('تاريخ الاستحقاق'), { target: { value: '2027-01-15' } })
    await user.click(within(dialog).getByRole('button', { name: 'حفظ' }))

    await waitFor(() => expect(update).toHaveBeenCalled())
    expect(update.mock.calls[0]).toEqual([3, { supplier_invoice_number: 'INV-10', supplier_invoice_date: null, description: null, due_date: '2027-01-15' }])
  })

  it('shows the payments on the invoice with its notes', async () => {
    vi.spyOn(purchaseInvoicesService, 'get').mockResolvedValue({
      ...invoice, payment_method: 'credit', lines: [], invoice_notes: [],
      payments: [{ id: 40, number: 'PV-000040', voucher_date: '2026-12-20', cash_account: 'الخزينة الرئيسية', amount: '250.00' }],
    })
    renderAt('/accounting/purchase-invoices/3', [...ALL, 'payment-vouchers.index'])

    const payments = await screen.findByTestId('purchase-invoice-payments')
    expect(payments).toHaveTextContent('250.00')
    expect(payments.querySelector('a')).toHaveAttribute('href', '/accounting/payment-vouchers/40')
  })
})
