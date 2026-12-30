import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { yardInvoicesService } from '../../api/yardInvoicesService'
import type { ClientInvoice } from '../../types/clientInvoice.type'
import type { BillableYardExits } from '../../types/yardInvoice.type'
import { ClientInvoiceDetailPage } from '../invoices/ClientInvoiceDetailPage'
import { YardInvoiceFormPage } from './YardInvoiceFormPage'
import { YardInvoicesListPage } from './YardInvoicesListPage'

vi.mock('@/features/clients/components/ClientSelect', () => ({ ClientSelect: () => null }))

const yard = { id: 3, name_ar: 'ساحة جدة', name_en: null }
const billable: BillableYardExits = {
  client: { id: 7, code: 'C7', name_ar: 'عميل', name_en: null }, yard, credit_days: 0, deposit_balance: '100.00', tax_rate: '15.00',
  exits: [
    { id: 11, entry_number: 'YE-1', container: 'MSCU1', entered_at: '2026-12-01', exited_at: '2026-12-05', storage_days: 4, total: '200.00', charges: [{ key: 'storage', description: 'تخزين MSCU1', quantity: '1.000', price: '200.00', total: '200.00' }] },
    { id: 12, entry_number: 'YE-2', container: 'MSCU2', entered_at: '2026-12-01', exited_at: '2026-12-06', storage_days: 5, total: '100.00', charges: [{ key: 'storage', description: 'تخزين MSCU2', quantity: '1.000', price: '100.00', total: '100.00' }] },
  ],
}
const invoice: ClientInvoice = {
  id: 5, number: 'CI-000005', status: 'issued', invoice_date: '2026-12-12', due_date: '2026-12-12', is_cash: true,
  client: billable.client, shipment: null, yard, tax_rate: '15.00', subtotal: '300.00', tax_amount: '45.00', total: '345.00', balance_total: '345.00', balance_subtotal: '300.00',
  collected_amount: '345.00', remaining_amount: '0.00', payment_status: 'paid', notes: null, invoice_notes: [], cancelled_at: null, created_at: null,
  receipts: [{ id: 1, number: 'RV-000001', receipt_date: '2026-12-12', source: 'cash', cash_account: 'خزنة الساحة', amount: '345.00' }],
  lines: [{ id: 1, type: 'yard_storage', description: 'تخزين MSCU1', quantity: '1.000', base_price: '300.00', unit_price: '300.00', total: '300.00', current_unit_price: null, current_total: null, trip: null, shipment_service_item_id: null, driver: null, driver_allowance: '0.00' }],
}
const page = (data: unknown[], summary: unknown) => ({ data, meta: { current_page: 1, last_page: 1, per_page: 15, total: data.length, from: 1, to: data.length }, links: {}, summary }) as never

const ALL = ['yard-invoices.index', 'yard-invoices.store', 'yard-invoices.cancel', 'yard-invoices.notes', 'yard-invoices.edit-details', 'client-receipts.store', 'yard-receipts.store']
const NEW = '/accounting/yard-invoices/new?client_id=7&yard_id=3'

function renderAt(path: string, permissions = ALL) {
  seedAuthUser({ roles: ['accounts'], permissions })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/accounting/yard-invoices" element={<YardInvoicesListPage />} />
          <Route path="/accounting/yard-invoices/new" element={<YardInvoiceFormPage />} />
          <Route path="/accounting/yard-invoices/:invoiceId" element={<ClientInvoiceDetailPage side="yards" />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('yard invoices', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.spyOn(yardInvoicesService, 'options').mockResolvedValue({ yards: [yard], cash_accounts: [{ id: 9, code: '1', name: 'خزنة الساحة', name_ar: 'خزنة الساحة', name_en: null, kind: 'cash_box' }] })
    vi.spyOn(yardInvoicesService, 'billable').mockResolvedValue(billable)
    vi.spyOn(yardInvoicesService, 'get').mockResolvedValue(invoice)
  })

  it('a cash client: the typed amount must equal the total, and a price is never lowered', async () => {
    const user = userEvent.setup()
    const issue = vi.spyOn(yardInvoicesService, 'issue').mockResolvedValue(invoice)
    renderAt(NEW)

    const price = await screen.findByLabelText('سعر تخزين MSCU1')
    const received = screen.getByLabelText(/المبلغ المستلم/)
    const submit = screen.getByRole('button', { name: /إصدار الفاتورة/ })
    expect(received).toHaveValue('')
    expect(screen.getByTestId('yi-totals')).toHaveTextContent('345.00')
    // the deposit does not cover the whole invoice
    expect(screen.getByRole('radio', { name: /من أمانة العميل/ })).toBeDisabled()

    await user.clear(price)
    await user.type(price, '150')
    await user.type(received, '345')
    await user.click(submit)
    expect(await screen.findByText(/السعر لا يقل عن/)).toBeInTheDocument()

    await user.clear(price)
    await user.type(price, '300')
    await user.click(submit)
    expect(await screen.findByText(/يجب أن يساوي إجمالي الفاتورة/)).toHaveTextContent('460.00')
    expect(issue).not.toHaveBeenCalled()

    await user.clear(received)
    await user.type(received, '460')
    await user.click(submit)
    await waitFor(() => expect(issue).toHaveBeenCalled())
    expect(issue.mock.calls[0][0]).toMatchObject({
      client_id: 7, yard_id: 3, exit_ids: [11, 12],
      prices: [{ yard_exit_id: 11, key: 'storage', unit_price: '300' }],
      payment: { source: 'cash', cash_account_id: 9, received_amount: '460' },
    })
  })

  it('pays from the deposit only while it covers the whole invoice', async () => {
    const user = userEvent.setup()
    vi.mocked(yardInvoicesService.billable).mockResolvedValue({ ...billable, deposit_balance: '200.00' })
    const issue = vi.spyOn(yardInvoicesService, 'issue').mockResolvedValue(invoice)
    renderAt(NEW)

    // 345 is over the 200 on deposit; without the first container it is 115
    expect(await screen.findByRole('radio', { name: /من أمانة العميل/ })).toBeDisabled()
    await user.click(screen.getByRole('checkbox', { name: 'MSCU1' }))
    await user.click(screen.getByRole('radio', { name: /من أمانة العميل/ }))
    await user.type(screen.getByLabelText(/المبلغ المسدد من الأمانة/), '115')
    await user.click(screen.getByRole('button', { name: /إصدار الفاتورة/ }))
    await waitFor(() => expect(issue).toHaveBeenCalled())
    expect(issue.mock.calls[0][0]).toMatchObject({ exit_ids: [12], payment: { source: 'deposits', cash_account_id: null, received_amount: '115' } })
  })

  it('is issued to be paid later by the manager only, never for an unregistered person', async () => {
    const user = userEvent.setup()
    const issue = vi.spyOn(yardInvoicesService, 'issue').mockResolvedValue(invoice)
    renderAt(NEW)
    await screen.findByTestId('yi-terms')
    expect(screen.queryByRole('radio', { name: /يُسدد لاحقًا/ })).not.toBeInTheDocument()
    cleanup()

    vi.mocked(yardInvoicesService.billable).mockResolvedValue({ ...billable, customer: { name: 'أحمد', phone: '0501234567', id_number: '2345678901' } })
    renderAt(NEW, [...ALL, 'yard-exits.release-unpaid'])
    await screen.findByTestId('yi-terms')
    expect(screen.queryByRole('radio', { name: /يُسدد لاحقًا/ })).not.toBeInTheDocument()
    cleanup()

    vi.mocked(yardInvoicesService.billable).mockResolvedValue(billable)
    renderAt(NEW, [...ALL, 'yard-exits.release-unpaid'])
    await user.click(await screen.findByRole('radio', { name: /يُسدد لاحقًا/ }))
    expect(screen.queryByLabelText(/المبلغ المستلم/)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /إصدار الفاتورة/ }))
    await waitFor(() => expect(issue).toHaveBeenCalled())
    expect(issue.mock.calls[0][0]).toMatchObject({ payment: { later: true } })
  })

  it('a credit client is not asked for a payment', async () => {
    vi.mocked(yardInvoicesService.billable).mockResolvedValue({ ...billable, credit_days: 30 })
    const issue = vi.spyOn(yardInvoicesService, 'issue').mockResolvedValue(invoice)
    renderAt(NEW)

    expect(await screen.findByTestId('yi-terms')).toHaveTextContent('آجل')
    expect(screen.queryByLabelText(/المبلغ المستلم/)).not.toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('button', { name: /إصدار الفاتورة/ }))
    await waitFor(() => expect(issue).toHaveBeenCalled())
    expect(issue.mock.calls[0][0]).not.toHaveProperty('payment')
  })

  it('lists the exits ready to invoice and warns about those without a client', async () => {
    vi.spyOn(yardInvoicesService, 'ready').mockResolvedValue(
      page([{ client: billable.client, yard, is_cash: true, exits: 2, amount: '300.00', last_exited_at: '2026-12-06' }], { without_client: 4 }),
    )
    renderAt('/accounting/yard-invoices?tab=ready')

    expect(await screen.findByRole('link', { name: /إصدار فاتورة عميل/ })).toHaveAttribute('href', NEW)
    expect(screen.getByTestId('exits-without-client')).toHaveTextContent('4')
  })

  it('a paid cash invoice is not cancelled before its receipt, and takes no addition note, due date or collection', async () => {
    const user = userEvent.setup()
    renderAt('/accounting/yard-invoices/5')

    await user.click(await screen.findByRole('button', { name: 'إجراءات' }))
    expect(screen.getByRole('button', { name: /إشعار تخفيض/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /إشعار إضافة/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /تعديل البيانات/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /تحصيل/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /إلغاء الفاتورة/ })).toBeDisabled()
    expect(screen.getByRole('button', { name: /إلغاء الفاتورة/ })).toHaveAttribute('title', expect.stringContaining('ألغِ السند أولاً'))
  })

  it('once its container left, the invoice is cancelled by the manager only, with a reason', async () => {
    const user = userEvent.setup()
    vi.spyOn(yardInvoicesService, 'get').mockResolvedValue({ ...invoice, is_cash: false, container_left: true, collected_amount: '0.00', remaining_amount: '345.00', payment_status: 'unpaid', receipts: [] })
    const cancel = vi.spyOn(yardInvoicesService, 'cancel').mockResolvedValue(invoice)
    const open = async () => {
      await user.click(await screen.findByRole('button', { name: 'إجراءات' }))
      await user.click(screen.getByRole('button', { name: /إلغاء الفاتورة/ }))
      return screen.findByRole('dialog')
    }
    renderAt('/accounting/yard-invoices/5')
    expect(await open()).toHaveTextContent('يحتاج موافقة المدير')
    expect(screen.queryByRole('button', { name: 'تأكيد الإلغاء' })).not.toBeInTheDocument()
    cleanup()

    renderAt('/accounting/yard-invoices/5', [...ALL, 'yard-invoices.cancel-released'])
    const dialog = await open()
    expect(within(dialog).getByRole('button', { name: 'تأكيد الإلغاء' })).toBeDisabled()
    await user.type(within(dialog).getByLabelText(/سبب الإلغاء/), 'فاتورة مكررة')
    await user.click(within(dialog).getByRole('button', { name: 'تأكيد الإلغاء' }))
    await waitFor(() => expect(cancel).toHaveBeenCalledWith(5, 'فاتورة مكررة'))
  })

  it('once its receipt is cancelled, a cash invoice is cancelled or collected again', async () => {
    const user = userEvent.setup()
    const owed = { ...invoice, collected_amount: '0.00', remaining_amount: '345.00' }
    vi.spyOn(yardInvoicesService, 'get').mockResolvedValue(owed as never)
    const cancel = vi.spyOn(yardInvoicesService, 'cancel').mockResolvedValue(invoice)
    renderAt('/accounting/yard-invoices/5')

    expect(await screen.findByRole('button', { name: /تحصيل/ })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'إجراءات' }))
    await user.click(screen.getByRole('button', { name: /إلغاء الفاتورة/ }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'تأكيد الإلغاء' }))
    await waitFor(() => expect(cancel).toHaveBeenCalledWith(5, null))
  })
})
