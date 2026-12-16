import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { formatAmount } from './shared/formatAmount'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import { shipmentServicesService } from '../api/shipmentServicesService'
import { serviceExpensesService } from '../api/serviceExpensesService'
import { accountsService } from '../api/accountsService'
import type { ShipmentServiceItem } from '../types/shipmentService.type'
import type { ServiceExpense } from '../types/serviceExpense.type'
import { AccountingServicesPage } from './AccountingServicesPage'

vi.mock('@/components/shared/ResourceOptionSelect', () => ({
  ResourceOptionSelect: ({ value, onChange }: { value: number | null; onChange: (id: number | null) => void }) => (
    <select data-testid="service-select" value={value ?? ''} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}>
      <option value="">—</option>
      <option value="7">تخزين</option>
    </select>
  ),
}))

const item: ShipmentServiceItem = {
  id: 5,
  shipment_id: 3,
  transport_trip_id: null,
  trip: null,
  service_id: 7,
  service: { id: 7, code: 'STR', name_ar: 'تخزين', name_en: null },
  quantity: '3.000',
  unit_label: 'يوم',
  contract_price: '100.00',
  price: '100.00',
  total: '300.00',
  expenses_total: '115.00',
  driver_amount: '60.00',
  available_amount: '125.00',
  shipment: { id: 3, transaction_number: 'GST0003', lifecycle_status: 'open', client: { id: 1, name_ar: 'عميل', name_en: null } },
  notes: null,
  invoiced_at: null,
  is_cancelled: false,
  created_at: '2026-12-10T10:00:00Z',
  updated_at: '',
}

const expense: ServiceExpense = {
  id: 9,
  number: 'PI-000001',
  type: 'purchase_invoice',
  shipment_service_item_id: 5,
  expense_date: '2026-12-10',
  payment_method: 'credit',
  party_type: 'supplier',
  party_id: 2,
  party: { id: 2, name_ar: 'مورد عمومي', name_en: null },
  supplier_invoice_number: 'INV-1',
  supplier_invoice_date: null,
  cash_account: null,
  expense_account: null,
  taxable: true,
  tax_rate: '15.00',
  subtotal: '100.00',
  tax_amount: '15.00',
  total: '115.00',
  description: null,
  lines: [{ id: 1, description: 'تخزين', quantity: '1.000', unit_price: '100.00', total: '100.00' }],
  journal_entry: { id: 1, entry_number: 'JE-000001', status: 'posted' },
  status: 'active',
  created_at: '',
  updated_at: '',
}

const ALL = [
  'shipment-services.index',
  'shipment-services.store',
  'service-expenses.index',
  'service-expenses.store',
  'service-expenses.update',
  'service-expenses.cancel',
  'prices.view',
]

function renderPage(permissions: string[] = ALL) {
  seedAuthUser({ roles: ['accounts'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AccountingServicesPage />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('AccountingServicesPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(shipmentServicesService, 'list').mockResolvedValue({
      data: [item],
      meta: { current_page: 1, last_page: 1, per_page: 15, total: 1, from: 1, to: 1 },
    } as never)
    vi.spyOn(serviceExpensesService, 'list').mockResolvedValue([expense])
    vi.spyOn(serviceExpensesService, 'taxSettings').mockResolvedValue({ purchase_tax_rate: 15, vat_registered: true })
    vi.spyOn(serviceExpensesService, 'parties').mockResolvedValue([{ id: 2, name: 'شركة التوريد' }])
    vi.spyOn(accountsService, 'options').mockResolvedValue([])
  })

  it('lists services with what was spent and what is left', async () => {
    renderPage()

    expect(await screen.findByText('GST0003')).toBeInTheDocument()
    expect(screen.getByText(formatAmount('60.00'))).toBeInTheDocument()
    expect(screen.getAllByText(formatAmount('115.00')).length).toBeGreaterThan(0)
    expect(screen.getByText(formatAmount('125.00'))).toBeInTheDocument()
    expect(screen.queryByText('عرض الخدمات الملغاة')).not.toBeInTheDocument()
  })

  it('hides every amount without prices.view', async () => {
    renderPage(['shipment-services.index'])

    expect(await screen.findByText('GST0003')).toBeInTheDocument()
    expect(screen.queryByText(formatMoney('125.00'))).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /المصروفات/ })).not.toBeInTheDocument()
  })

  it('opens the expenses and adds a purchase invoice with VAT computed', async () => {
    const user = userEvent.setup()
    const addInvoice = vi.spyOn(serviceExpensesService, 'addInvoice').mockResolvedValue(expense)
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'المصروفات 5' }))
    expect(await screen.findByText('PI-000001')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'فاتورة مشتريات' }))
    const form = await screen.findByTestId('purchase-invoice-form')
    await waitFor(() => expect(within(form).getByRole('option', { name: 'شركة التوريد' })).toBeInTheDocument())
    await user.selectOptions(within(form).getByLabelText('المورد'), '2')
    await user.type(within(form).getByLabelText('وصف البند 1'), 'نقل')
    await user.type(within(form).getByLabelText('سعر الوحدة 1'), '200')

    expect(within(screen.getByTestId('pi-totals')).getByText(formatMoney('230.00'))).toBeInTheDocument()

    await user.click(within(form).getByRole('button', { name: 'حفظ الفاتورة' }))
    await waitFor(() =>
      expect(addInvoice).toHaveBeenCalledWith(5, expect.objectContaining({
        party_type: 'supplier',
        party_id: 2,
        payment_method: 'credit',
        taxable: true,
        lines: [{ description: 'نقل', quantity: 1, unit_price: 200 }],
      }))
    )
  })

  it('the add expense button opens on the choice of a purchase invoice or a payment voucher', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'إضافة مصروف 5' }))
    const choice = await screen.findByTestId('expense-kind-choice')
    expect(screen.queryByTestId('service-expenses')).not.toBeInTheDocument()

    await user.click(within(choice).getByRole('button', { name: /سند صرف/ }))
    await user.click(await screen.findByRole('button', { name: 'إلغاء' }))
    expect(await screen.findByTestId('service-expenses')).toBeInTheDocument()
  })

  it('adds a service from the list: the shipment is picked inside the form', async () => {
    const user = userEvent.setup()
    const shipment = { id: 3, transaction_number: 'TR-0003', transaction_date: null, lifecycle_status: 'open', client: { id: 1, name_ar: 'عميل', name_en: null }, services_count: 0, services_total: '0.00' }
    const shipments = vi.spyOn(shipmentServicesService, 'shipments').mockResolvedValue({
      data: [shipment],
      meta: { current_page: 1, last_page: 1, per_page: 8, total: 1, from: 1, to: 1 },
    } as never)
    vi.spyOn(shipmentServicesService, 'shipment').mockResolvedValue({ shipment, contract: { id: 9, contract_number: 'CTR-9' }, contract_error: null, trips: [] } as never)
    vi.spyOn(shipmentServicesService, 'contractPrice').mockResolvedValue('80.00')
    const add = vi.spyOn(shipmentServicesService, 'add').mockResolvedValue(item)
    renderPage()

    await user.click(await screen.findByRole('button', { name: /إضافة خدمة/ }))
    const form = screen.getByTestId('shipment-service-form')
    expect(within(form).getByRole('button', { name: 'حفظ' })).toBeDisabled()
    await user.type(within(form).getByLabelText(/الشحنة/), 'TR-3')
    await waitFor(() => expect(shipments).toHaveBeenLastCalledWith(expect.objectContaining({ search: 'TR-3' })))
    await user.click(await within(form).findByRole('option', { name: /TR-0003/ }))
    expect(await within(form).findByTestId('picked-shipment')).toHaveTextContent('TR-0003')

    await user.selectOptions(within(form).getByTestId('service-select'), '7')
    await user.click(within(form).getByRole('button', { name: 'حفظ' }))
    await waitFor(() => expect(add).toHaveBeenCalledWith(3, expect.objectContaining({ service_id: 7 })))
  })
})
