import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { formatAmount } from '../shared/formatAmount'
import { serviceExpensesService } from '../../api/serviceExpensesService'
import { accountsService } from '../../api/accountsService'
import type { ServiceExpense } from '../../types/serviceExpense.type'
import { ServiceExpensesListPage } from './ServiceExpensesListPage'

const voucher: ServiceExpense = {
  id: 4,
  number: 'PV-000001',
  type: 'payment_voucher',
  shipment_service_item_id: 5,
  expense_date: '2026-12-10',
  payment_method: 'cash',
  party_type: null,
  party_id: null,
  party: null,
  supplier_invoice_number: null,
  supplier_invoice_date: null,
  cash_account: { id: 11, code: '1001001001001', name: '1001001001001 — الخزينة الرئيسية' },
  expense_account: { id: 12, code: '5001001', name: '5001001 — مصروفات الخدمات' },
  taxable: false,
  tax_rate: '0.00',
  subtotal: '70.00',
  tax_amount: '0.00',
  total: '70.00',
  description: 'إكرامية',
  journal_entry: { id: 1, entry_number: 'JE-000001', status: 'posted' },
  service_item: {
    id: 5,
    shipment_id: 3,
    invoiced_at: null,
    service: { id: 7, name_ar: 'تخزين', name_en: null },
    shipment: { id: 3, transaction_number: 'GST0003', client: { id: 1, name_ar: 'عميل', name_en: null } },
  },
  status: 'active',
  created_at: '',
  updated_at: '',
}

function renderPage(permissions: string[]) {
  seedAuthUser({ roles: ['accounts'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <ServiceExpensesListPage />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('ServiceExpensesListPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(serviceExpensesService, 'all').mockResolvedValue({
      data: [voucher],
      meta: { current_page: 1, last_page: 1, per_page: 15, total: 1, from: 1, to: 1 },
    } as never)
    vi.spyOn(serviceExpensesService, 'taxSettings').mockResolvedValue({ purchase_tax_rate: 15, vat_registered: true })
    vi.spyOn(accountsService, 'options').mockResolvedValue([
      { id: 11, code: '1001001001001', name: '1001001001001 — الخزينة الرئيسية', name_ar: 'الخزينة الرئيسية', name_en: null, kind: 'cash_box' },
      { id: 12, code: '5001001', name: '5001001 — مصروفات الخدمات', name_ar: 'مصروفات الخدمات', name_en: null, kind: 'expense' },
    ])
  })

  it('shows the summary of the filtered active expenses above the list', async () => {
    vi.spyOn(serviceExpensesService, 'all').mockResolvedValue({
      data: [],
      meta: { current_page: 1, last_page: 1, per_page: 15, total: 0, from: 0, to: 0 },
      summary: { active_count: 2, total: '90.00', purchase_invoices_total: '70.00', payment_vouchers_total: '20.00' },
    } as never)
    renderPage(['service-expenses.index', 'prices.view'])

    expect(await screen.findByTestId('summary-total')).toHaveTextContent('90.00')
    expect(screen.getByTestId('summary-invoices')).toHaveTextContent('70.00')
    expect(screen.getByTestId('summary-vouchers')).toHaveTextContent('20.00')
    expect(screen.getByTestId('summary-count')).toHaveTextContent('2')
  })

  it('lists expenses with their shipment and service and edits a voucher', async () => {
    const user = userEvent.setup()
    const update = vi.spyOn(serviceExpensesService, 'update').mockResolvedValue(voucher)
    renderPage(['service-expenses.index', 'service-expenses.update', 'service-expenses.cancel', 'prices.view'])

    expect(await screen.findByText('PV-000001')).toBeInTheDocument()
    expect(screen.getByText('GST0003')).toBeInTheDocument()
    expect(screen.getByText(formatAmount('70.00'))).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'تعديل PV-000001' }))
    const amount = await screen.findByLabelText(/المبلغ/)
    await user.clear(amount)
    await user.type(amount, '90')
    await user.click(screen.getByRole('button', { name: 'حفظ السند' }))

    await waitFor(() =>
      expect(update).toHaveBeenCalledWith(4, expect.objectContaining({ amount: 90, cash_account_id: 11, expense_account_id: 12 }))
    )
  })

  it('cancels an expense after confirming', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const cancel = vi.spyOn(serviceExpensesService, 'cancel').mockResolvedValue({ ...voucher, status: 'cancelled' })
    renderPage(['service-expenses.index', 'service-expenses.cancel'])

    await user.click(await screen.findByRole('button', { name: 'إلغاء PV-000001' }))
    await waitFor(() => expect(cancel).toHaveBeenCalledWith(4))
    expect(screen.queryByRole('button', { name: 'تعديل PV-000001' })).not.toBeInTheDocument()
  })

  it('shows a service purchase invoice with a link to its page and no edit', async () => {
    const invoice: ServiceExpense = {
      ...voucher,
      id: 9,
      number: 'PI-000003',
      type: 'purchase_invoice',
      payment_method: 'credit',
      party_type: 'supplier',
      party_id: 2,
      party: { id: 2, name_ar: 'ورشة', name_en: null },
      cash_account: null,
      purchase_invoice: { id: 3, number: 'PI-000003', due_date: '2026-12-20', status: 'active' },
    }
    vi.spyOn(serviceExpensesService, 'all').mockResolvedValue({
      data: [invoice],
      meta: { current_page: 1, last_page: 1, per_page: 15, total: 1, from: 1, to: 1 },
    } as never)
    renderPage(['service-expenses.index', 'service-expenses.update', 'service-expenses.cancel'])

    const link = await screen.findByRole('link', { name: 'عرض الفاتورة PI-000003' })
    expect(link).toHaveAttribute('href', '/accounting/purchase-invoices/3')
    expect(screen.queryByRole('button', { name: 'تعديل PI-000003' })).not.toBeInTheDocument()
  })
})
