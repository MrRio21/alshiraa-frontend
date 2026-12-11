import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { purchaseInvoicesService } from '../../api/purchaseInvoicesService'
import { serviceExpensesService } from '../../api/serviceExpensesService'
import type { BillableTrip, PurchaseInvoice } from '../../types/purchaseInvoice.type'
import { PurchaseInvoicesListPage } from './PurchaseInvoicesListPage'
import { PurchaseInvoiceFormPage } from './PurchaseInvoiceFormPage'

const invoice: PurchaseInvoice = {
  id: 3,
  number: 'PI-000004',
  party_type: 'carrier',
  party_id: 5,
  party: { id: 5, name_ar: 'ناقل الشمال', name_en: null },
  invoice_date: '2026-12-10',
  payment_method: 'credit',
  cash_account: null,
  supplier_invoice_number: 'INV-9',
  supplier_invoice_date: null,
  taxable: false,
  tax_rate: '0.00',
  subtotal: '1500.00',
  tax_amount: '0.00',
  total: '1500.00',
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
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

const ALL = ['purchase-invoices.index', 'purchase-invoices.store', 'purchase-invoices.update', 'purchase-invoices.cancel', 'prices.view']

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

  it('lists invoices with their actions', async () => {
    renderAt('/accounting/purchase-invoices', ALL)

    expect(await screen.findByText('PI-000004')).toBeInTheDocument()
    expect(screen.getByLabelText('تعديل PI-000004')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /فاتورة ناقل/ })).toBeInTheDocument()
  })

  it('picks all carrier trips across shipments and chooses the current contract price', async () => {
    vi.spyOn(purchaseInvoicesService, 'billableTrips').mockResolvedValue([trip(1, '1000.00', '1100.00'), trip(2, '500.00')])
    const add = vi.spyOn(purchaseInvoicesService, 'add').mockResolvedValue(invoice)
    const user = userEvent.setup()
    renderAt('/accounting/purchase-invoices/new?party=carrier', ALL)

    await waitFor(() => expect(screen.getByLabelText(/الناقل/)).not.toBeDisabled())
    await user.selectOptions(screen.getByLabelText(/الناقل/), '5')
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
})
