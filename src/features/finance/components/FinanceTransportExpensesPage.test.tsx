import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { FinanceTransportExpensesPage } from './FinanceTransportExpensesPage'

const postJournal = vi.fn()
const createVehicle = vi.fn()

vi.mock('@/features/suppliers/components/SupplierSelect', () => ({
  SupplierSelect: ({
    value,
    onChange,
  }: {
    value: number | null
    onChange: (id: number | null) => void
  }) => (
    <select
      data-testid="supplier-select"
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
    >
      <option value="">—</option>
      <option value="7">مورد النقل</option>
    </select>
  ),
}))

vi.mock('@/components/shared/ResourceOptionSelect', () => ({
  ResourceOptionSelect: ({
    value,
    onChange,
  }: {
    value: number | null
    onChange: (id: number | null) => void
  }) => (
    <select
      data-testid="vehicle-select"
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
    >
      <option value="">—</option>
      <option value="3">ABC 1234</option>
    </select>
  ),
}))

vi.mock('../hooks/useAccountsChart', () => ({
  useCashBankAccounts: () => ({
    data: [
      {
        id: 20,
        code: '1110',
        name_ar: 'الصندوق',
        is_header: true,
        children: [
          {
            id: 21,
            code: '1111',
            name_ar: 'الخزينة الرئيسية',
            is_header: false,
            is_active: true,
          },
        ],
      },
    ],
    isLoading: false,
  }),
}))

vi.mock('../hooks/useFinanceTransportExpenses', () => ({
  useFinanceTransportExpenses: ({ kind }: { kind: 'vehicle' | 'trip' }) => ({
    data: {
      data:
        kind === 'vehicle'
          ? [
              {
                id: 11,
                transport_trip_id: null,
                expense_type: 'fuel',
                amount: 80,
                currency_code: 'SAR',
                expense_date: '2026-09-19',
                status: 'approved',
                ledger_kind: 'vehicle',
                account: { code: '5210', name_ar: 'مصروفات النقل' },
                vehicle: { id: 3, plate_letters_en: 'ABC', plate_number: '1234' },
                vehicle_number: 'ABC 1234',
                created_by_user: { id: 5, name: 'نورا' },
                journal_entry: { id: 3, entry_number: 'JE-VEH-1' },
                receipt_exists: true,
              },
            ]
          : [
              {
                id: 22,
                transport_trip_id: 8,
                expense_type: 'carrier_purchase',
                amount: 400,
                currency_code: 'SAR',
                expense_date: '2026-09-18',
                status: 'approved',
                ledger_kind: 'trip',
                account: { code: '5210', name_ar: 'مصروفات النقل' },
                trip: { id: 8, trip_number: 'TRP-8' },
                transport_order_id: 12,
                journal_entry: { id: 9, entry_number: 'JE-20260919-0001' },
                invoice_number: 'INV-88',
                receipt_exists: true,
              },
              {
                id: 23,
                transport_trip_id: 8,
                expense_type: 'fuel',
                amount: 80,
                currency_code: 'SAR',
                expense_date: '2026-09-19',
                status: 'approved',
                ledger_kind: 'trip',
                account: { code: '5210', name_ar: 'مصروفات النقل' },
                trip: { id: 8, trip_number: 'TRP-8' },
                created_by_user: { id: 5, name: 'نورا' },
                journal_entry: null,
                receipt_exists: false,
              },
            ],
    },
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }),
  usePostFinanceTransportExpenseJournal: () => ({
    mutate: postJournal,
    isPending: false,
    variables: undefined,
  }),
  useCreateFinanceVehicleTransportExpense: () => ({
    mutate: createVehicle,
    isPending: false,
    variables: undefined,
  }),
  useUploadFinanceTransportExpenseReceipt: () => ({
    mutate: vi.fn(),
    isPending: false,
    variables: undefined,
  }),
  useViewFinanceTransportExpenseReceipt: () => ({
    mutate: vi.fn(),
    isPending: false,
    variables: undefined,
  }),
}))

function renderPage() {
  seedAuthUser({
    permissions: ['transport-expenses.index', 'general-expenses.store', 'suppliers.index'],
  })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <FinanceTransportExpensesPage />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('FinanceTransportExpensesPage', () => {
  beforeEach(() => {
    postJournal.mockClear()
    createVehicle.mockClear()
  })

  it('lets accounting create a public vehicle expense without a trip', async () => {
    const user = userEvent.setup()
    renderPage()

    expect(screen.getByRole('heading', { name: 'مصروفات النقل' })).toBeInTheDocument()
    expect(screen.getByTestId('ledger-account-hint')).toHaveTextContent('5210')
    expect(screen.getByTestId('ledger-row-11')).toHaveTextContent('ABC 1234')
    expect(screen.getByTestId('ledger-row-11')).toHaveTextContent('نورا')
    expect(screen.getByTestId('ledger-doc-11')).toHaveTextContent('مستند')
    expect(screen.queryByText('أحمد')).not.toBeInTheDocument()
    await user.click(screen.getByTestId('add-vehicle-expense'))
    await user.selectOptions(screen.getByTestId('vehicle-select'), '3')
    await user.selectOptions(screen.getByTestId('expense-classification'), 'fuel')
    await user.type(screen.getByTestId('expense-description'), 'بنزين عام')
    await user.type(screen.getByTestId('expense-amount'), '80')
    await user.click(screen.getByTestId('confirm-post-journal'))
    expect(createVehicle).toHaveBeenCalledWith(
      expect.objectContaining({
        vehicle_id: 3,
        is_purchase_invoice: false,
        classification: 'fuel',
        description: 'بنزين عام',
        amount: 80,
        account_id: 21,
      }),
      expect.any(Object)
    )
    expect(postJournal).not.toHaveBeenCalled()
  })

  it('posts a trip expense from the trip ledger', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByTestId('ledger-kind-trip'))
    await user.click(screen.getByRole('button', { name: 'ترحيل قيد محاسبي' }))
    await user.click(screen.getByTestId('confirm-post-journal'))
    expect(postJournal).toHaveBeenCalledWith(
      {
        expenseId: 23,
        is_purchase_invoice: false,
        supplier_id: null,
        invoice_number: null,
        tax_amount: 0,
        classification: 'fuel',
        description: null,
        amount: 80,
        items: undefined,
        account_id: 21,
      },
      expect.any(Object)
    )
  })

  it('requires supplier and invoice number for a purchase invoice', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByTestId('ledger-kind-trip'))
    await user.click(screen.getByRole('button', { name: 'ترحيل قيد محاسبي' }))
    await user.click(screen.getByTestId('purchase-invoice-yes'))
    expect(screen.getByTestId('confirm-post-journal')).toBeDisabled()
    await user.selectOptions(screen.getByTestId('supplier-select'), '7')
    await user.type(screen.getByTestId('purchase-invoice-number'), 'INV-88')
    await user.type(screen.getByTestId('purchase-item-description-0'), 'وقود')
    await user.clear(screen.getByTestId('purchase-tax-amount'))
    await user.type(screen.getByTestId('purchase-tax-amount'), '12')
    await user.click(screen.getByTestId('confirm-post-journal'))
    expect(postJournal).toHaveBeenCalledWith(
      {
        expenseId: 23,
        is_purchase_invoice: true,
        supplier_id: 7,
        invoice_number: 'INV-88',
        tax_amount: 12,
        classification: null,
        description: null,
        amount: 80,
        items: [{ description: 'وقود', amount: 80 }],
        account_id: 21,
      },
      expect.any(Object)
    )
  })

  it('switches to trip expenses and shows the posted journal number', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByTestId('ledger-kind-trip'))
    expect(screen.getByTestId('ledger-account-hint')).toHaveTextContent('5210')
    expect(screen.getByTestId('ledger-row-22')).toHaveTextContent('تكلفة الناقل')
    expect(screen.getByTestId('ledger-row-22')).toHaveTextContent('JE-20260919-0001')
    expect(screen.getByTestId('ledger-doc-22')).toHaveTextContent('مستند')
    expect(screen.getByTestId('ledger-doc-23')).toHaveTextContent('رفع')
  })
})
