import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { clientInvoicesService } from '../../api/clientInvoicesService'
import type { BillableClientItems, ClientInvoice } from '../../types/clientInvoice.type'
import { ClientInvoiceFormPage } from './ClientInvoiceFormPage'
import { ClientInvoiceDetailPage } from './ClientInvoiceDetailPage'
import { ClientInvoicesListPage } from './ClientInvoicesListPage'
import { pickOption } from '@/test/pickOption'

vi.mock('@/features/clients/components/ClientSelect', () => ({
  ClientSelect: ({ onChange }: { onChange: (id: number | null) => void }) => (
    <button type="button" onClick={() => onChange(7)}>pick-client</button>
  ),
}))

const items: BillableClientItems = {
  shipment: { id: 40, transaction_number: 'GST40', client: { id: 7, name_ar: 'عميل', name_en: null } },
  payment_terms: { days: 30, source: 'contract' },
  deposit_balance: '0.00',
  trips: [
    {
      id: 1, trip_number: 'TRP-1', leg_type: 'delivery', completed_at: '2026-12-10T10:00:00Z', from: 'جدة', to: 'الرياض',
      containers: ['MSCU1'], driver: null, client_price: '1000.00', current_contract_price: '1200.00', price_changed: true,
    },
  ],
  services: [
    { id: 9, service: { id: 3, code: 'S1', name_ar: 'تخزين', name_en: null }, quantity: '2.000', unit_label: null, price: '50.00', total: '100.00', notes: null, transport_trip_id: null },
  ],
}

const invoice: ClientInvoice = {
  id: 5, number: 'CI-000005', status: 'issued', invoice_date: '2026-12-12', due_date: '2027-01-11', is_cash: false,
  client: { id: 7, code: 'C7', name_ar: 'عميل', name_en: null }, shipment: { id: 40, transaction_number: 'GST40' },
  tax_rate: '15.00', subtotal: '1100.00', tax_amount: '165.00', total: '1265.00', balance_total: '1265.00', balance_subtotal: '1100.00',
  collected_amount: '0.00', remaining_amount: '1265.00', payment_status: 'unpaid', receipts: [], notes: null, lines: [], invoice_notes: [], created_by: 'أحمد', cancelled_at: null, created_at: null,
}

function renderAt(path: string, permissions: string[]) {
  seedAuthUser({ roles: ['accounts'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/accounting/client-invoices" element={<ClientInvoicesListPage />} />
          <Route path="/accounting/client-invoices/new" element={<ClientInvoiceFormPage />} />
          <Route path="/accounting/client-invoices/:invoiceId" element={<ClientInvoiceDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

const ALL = ['client-invoices.index', 'client-invoices.store', 'client-invoices.cancel', 'client-invoices.notes']

describe('client invoices', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(clientInvoicesService, 'shipments').mockResolvedValue([{ id: 40, transaction_number: 'GST40', billable_trips: 1, billable_services: 1 }])
    vi.spyOn(clientInvoicesService, 'billable').mockResolvedValue(items)
    vi.spyOn(clientInvoicesService, 'get').mockResolvedValue(invoice)
  })

  it('the list shows the summary of the filtered issued invoices above the table', async () => {
    vi.spyOn(clientInvoicesService, 'list').mockResolvedValue({
      data: [invoice],
      meta: { current_page: 1, last_page: 1, per_page: 15, total: 1, from: 1, to: 1 },
      links: { first: null, last: null, prev: null, next: null },
      summary: { issued_count: 4, balance_total: '5000.00', collected: '3200.50', remaining: '1799.50' },
    })
    renderAt('/accounting/client-invoices', ALL)

    expect(await screen.findByTestId('summary-balance')).toHaveTextContent('5,000.00')
    expect(screen.getByTestId('summary-collected')).toHaveTextContent('3,200.50')
    expect(screen.getByTestId('summary-remaining')).toHaveTextContent('1,799.50')
    expect(screen.getByTestId('summary-count')).toHaveTextContent('4')
    expect(screen.getByText('CI-000005')).toBeInTheDocument()
  })

  it('the ready tab lists shipments to invoice and opens the form straight on one', async () => {
    const user = userEvent.setup()
    vi.spyOn(clientInvoicesService, 'list').mockResolvedValue({ data: [], meta: { current_page: 1, last_page: 1, per_page: 15, total: 0, from: null, to: null } } as never)
    const ready = vi.spyOn(clientInvoicesService, 'ready').mockResolvedValue({
      data: [{ id: 40, transaction_number: 'GST40', bl_number: 'BL-9', client: { id: 7, code: 'C7', name_ar: 'عميل', name_en: null }, billable_trips: 1, billable_services: 1, last_completed_at: '2026-12-10 10:00:00' }],
      meta: { current_page: 1, last_page: 1, per_page: 15, total: 1, from: 1, to: 1 },
    } as never)
    renderAt('/accounting/client-invoices', ALL)

    await user.click(await screen.findByRole('tab', { name: 'جاهزة للفوترة' }))
    expect(await screen.findByText('GST40')).toBeInTheDocument()
    expect(screen.getByText('BL-9')).toBeInTheDocument()
    await user.type(screen.getByPlaceholderText(/اسم العميل/), 'عميل')
    await waitFor(() => expect(ready).toHaveBeenLastCalledWith(expect.objectContaining({ search: 'عميل' })))

    await user.click(screen.getByRole('link', { name: /إصدار فاتورة GST40/ }))
    // the form opens on the shipment with its lines; no client or shipment to pick
    expect(await screen.findByTestId('price-changed-1')).toBeInTheDocument()
  })

  it('without the issue permission there is no ready tab', async () => {
    vi.spyOn(clientInvoicesService, 'list').mockResolvedValue({
      data: [invoice],
      meta: { current_page: 1, last_page: 1, per_page: 15, total: 1, from: 1, to: 1 },
      links: { first: null, last: null, prev: null, next: null },
    } as never)
    renderAt('/accounting/client-invoices', ['client-invoices.index'])
    expect(await screen.findByText('CI-000005')).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'جاهزة للفوترة' })).not.toBeInTheDocument()
  })

  it('issues one shipment: the accountant takes the new contract price, may raise but not lower a price', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const issue = vi.spyOn(clientInvoicesService, 'issue').mockResolvedValue(invoice)
    renderAt('/accounting/client-invoices/new', ALL)

    await user.click(screen.getByText('pick-client'))
    await pickOption(user, await screen.findByLabelText(/الشحنة/), '40')

    expect(await screen.findByTestId('price-changed-1')).toBeInTheDocument()
    // The due date follows the contract's payment terms; the accountant may change it.
    expect(screen.getByTestId('ci-terms')).toHaveTextContent('مدة السداد من العقد: 30 يوم')
    await user.click(screen.getByRole('radio', { name: /سعر العقد الحالي/ }))

    const servicePrice = screen.getByLabelText('سعر تخزين')
    await user.clear(servicePrice)
    await user.type(servicePrice, '40')
    await user.click(screen.getByRole('button', { name: /إصدار الفاتورة/ }))
    expect(await screen.findByText(/السعر لا يقل عن/)).toBeInTheDocument()
    expect(issue).not.toHaveBeenCalled()

    await user.clear(servicePrice)
    await user.type(servicePrice, '60')
    await user.click(screen.getByRole('button', { name: /إصدار الفاتورة/ }))

    await waitFor(() => expect(issue).toHaveBeenCalled())
    const sent = issue.mock.calls[0][0]
    expect(sent.due_date > sent.invoice_date).toBe(true)
    expect(issue.mock.calls[0][0]).toMatchObject({
      client_id: 7,
      shipment_id: 40,
      lines: [
        { type: 'trip', transport_trip_id: 1, use_current_price: true, unit_price: 1200 },
        { type: 'service', shipment_service_item_id: 9, unit_price: 60 },
      ],
    })
  })

  it('when the client has deposits the invoice is collected from them on issue, unless the accountant unticks it', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.spyOn(clientInvoicesService, 'billable').mockResolvedValue({ ...items, deposit_balance: '500.00' })
    const issue = vi.spyOn(clientInvoicesService, 'issue').mockResolvedValue(invoice)
    renderAt('/accounting/client-invoices/new', [...ALL, 'client-receipts.store'])

    await user.click(screen.getByText('pick-client'))
    await pickOption(user, await screen.findByLabelText(/الشحنة/), '40')

    const option = within(await screen.findByTestId('ci-apply-deposits')).getByRole('checkbox')
    expect(option).toBeChecked()
    await user.click(screen.getByRole('button', { name: /إصدار الفاتورة/ }))
    await waitFor(() => expect(issue).toHaveBeenCalledTimes(1))
    expect(issue.mock.calls[0][0]).toMatchObject({ apply_deposits: true })
  })

  it('an issued invoice offers reduction / addition notes with their formal names, and cancelling', async () => {
    const user = userEvent.setup()
    const line = (id: number, description: string, price: string, current: string) => ({
      id, type: 'trip' as const, description, quantity: '2.000', base_price: price, unit_price: price, total: String(Number(price) * 2),
      current_unit_price: current, current_total: String(Number(current) * 2), trip: null, shipment_service_item_id: null, driver: null, driver_allowance: '0.00',
    })
    vi.spyOn(clientInvoicesService, 'get').mockResolvedValue({ ...invoice, lines: [line(21, 'رحلة 1', '600.00', '550.00'), line(22, 'رحلة 2', '500.00', '500.00')] })
    const addNote = vi.spyOn(clientInvoicesService, 'addNote').mockResolvedValue({
      id: 1, number: 'CN-000001', type: 'reduction', type_label: 'إشعار تخفيض', formal_label: 'إشعار دائن', note_date: '2026-12-12',
      reason: 'خصم', tax_rate: '15.00', subtotal: '100.00', tax_amount: '15.00', total: '115.00', automatic: false, lines: [], created_by: null, created_at: null,
    })
    renderAt('/accounting/client-invoices/5', ALL)

    await user.click(await screen.findByRole('button', { name: 'إجراءات' }))
    await user.click(screen.getByRole('button', { name: /إشعار تخفيض/ }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('(إشعار دائن)')).toBeInTheDocument()
    expect(within(dialog).getByTestId('note-lines-hint')).toHaveTextContent('سعر الوحدة الجديد (وليس إجمالي البند)')
    // The current price (after earlier notes) is where the note starts; a higher price is refused on a reduction.
    expect(within(dialog).getByText(/^550/)).toBeInTheDocument()
    await user.type(within(dialog).getByLabelText('سعر الوحدة الجديد 2'), '700')
    expect(within(dialog).getByText('يجب أن يكون أقل من السعر الحالي')).toBeInTheDocument()
    await user.clear(within(dialog).getByLabelText('سعر الوحدة الجديد 2'))
    await user.type(within(dialog).getByLabelText('سعر الوحدة الجديد 1'), '500')
    expect(within(dialog).getByTestId('note-total')).toHaveTextContent(/100/)
    await user.type(within(dialog).getByLabelText(/السبب/), 'خصم')
    await user.click(within(dialog).getByRole('button', { name: 'إصدار الإشعار' }))
    await waitFor(() => expect(addNote).toHaveBeenCalledWith(5, expect.objectContaining({ type: 'reduction', reason: 'خصم', lines: [{ line_id: 21, unit_price: '500' }] })))

    await user.click(screen.getByRole('button', { name: 'إجراءات' }))
    expect(screen.getByRole('button', { name: /إلغاء الفاتورة/ })).toBeEnabled()
    expect(screen.queryByRole('button', { name: /تعديل/ })).not.toBeInTheDocument()
  })

  it('shows how much is collected and hides the driver allowance column when no line has one', async () => {
    vi.spyOn(clientInvoicesService, 'get').mockResolvedValue({
      ...invoice,
      collected_amount: '632.50',
      remaining_amount: '632.50',
      payment_status: 'partial',
      lines: [{
        id: 31, type: 'service' as const, description: 'غرامة تأخير', quantity: '1.000', base_price: '1100.00', unit_price: '1100.00', total: '1100.00',
        current_unit_price: null, current_total: null, trip: null, shipment_service_item_id: 4, driver: null, driver_allowance: '0.00',
      }],
    })
    renderAt('/accounting/client-invoices/5', ALL)

    expect(await screen.findByRole('progressbar', { name: 'نسبة التحصيل' })).toHaveAttribute('aria-valuenow', '50')
    expect(screen.getByText('خدمة')).toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: 'رد السائق' })).not.toBeInTheDocument()
  })

  it('an invoice with collections cannot be cancelled', async () => {
    vi.spyOn(clientInvoicesService, 'get').mockResolvedValue({ ...invoice, collected_amount: '500.00' })
    renderAt('/accounting/client-invoices/5', ALL)
    await userEvent.setup().click(await screen.findByRole('button', { name: 'إجراءات' }))
    expect(screen.getByRole('button', { name: /إلغاء الفاتورة/ })).toBeDisabled()
  })

  it('only the due date of an issued invoice is edited, with its own permission', async () => {
    const update = vi.spyOn(clientInvoicesService, 'updateDueDate').mockResolvedValue(invoice)
    const user = userEvent.setup()
    renderAt('/accounting/client-invoices/5', [...ALL, 'client-invoices.edit-details'])

    await user.click(await screen.findByRole('button', { name: 'إجراءات' }))
    await user.click(screen.getByRole('button', { name: 'تعديل البيانات' }))
    const dialog = await screen.findByRole('dialog')
    fireEvent.change(within(dialog).getByLabelText('تاريخ الاستحقاق'), { target: { value: '2099-01-31' } })
    await user.click(within(dialog).getByRole('button', { name: 'حفظ' }))

    await waitFor(() => expect(update).toHaveBeenCalledWith(5, '2099-01-31'))
  })
})
