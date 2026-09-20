import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { CreatePaymentVoucherPage } from './CreatePaymentVoucherPage'

const mutate = vi.fn()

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
      <option value="7">مورد المكتب</option>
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

vi.mock('../hooks/useGeneralExpenses', () => ({
  useCreateGeneralExpense: () => ({ mutate, isPending: false }),
}))

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <CreatePaymentVoucherPage />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('CreatePaymentVoucherPage', () => {
  beforeEach(() => {
    mutate.mockReset()
    seedAuthUser({ permissions: ['general-expenses.store', 'suppliers.index'] })
  })

  it('saves a normal expense with a document on the line', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.selectOptions(screen.getByLabelText('الحساب الرئيسي'), '20')
    await user.selectOptions(screen.getByLabelText('الحساب الفرعي (ترحيل)'), '21')
    await user.type(screen.getByTestId('normal-item-category-0'), 'utilities')
    await user.type(screen.getByTestId('normal-item-description-0'), 'كهرباء')
    await user.type(screen.getByTestId('normal-item-amount-0'), '80')

    const file = new File(['pdf'], 'bill.pdf', { type: 'application/pdf' })
    await user.upload(screen.getByTestId('line-file-0'), file)
    await user.click(screen.getByTestId('save-general-expense'))

    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        account_id: 21,
        is_purchase_invoice: false,
        lines: [
          expect.objectContaining({
            category: 'utilities',
            description: 'كهرباء',
            amount: 80,
            file,
          }),
        ],
      }),
      expect.any(Object)
    )
  })

  it('saves a purchase invoice with supplier, items, tax, and a document', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByTestId('expense-type-purchase'))
    await user.selectOptions(screen.getByLabelText('الحساب الرئيسي'), '20')
    await user.selectOptions(screen.getByLabelText('الحساب الفرعي (ترحيل)'), '21')
    await user.selectOptions(screen.getByTestId('supplier-select'), '7')
    await user.type(screen.getByTestId('purchase-invoice-number'), 'INV-22')
    await user.clear(screen.getByTestId('purchase-tax-amount'))
    await user.type(screen.getByTestId('purchase-tax-amount'), '15')
    await user.type(screen.getByTestId('purchase-item-description-0'), 'ورق')
    await user.type(screen.getByTestId('purchase-item-amount-0'), '100')

    const file = new File(['pdf'], 'invoice.pdf', { type: 'application/pdf' })
    await user.upload(screen.getByTestId('line-file-0'), file)
    await user.click(screen.getByTestId('save-general-expense'))

    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        account_id: 21,
        is_purchase_invoice: true,
        supplier_id: 7,
        invoice_number: 'INV-22',
        tax_amount: 15,
        lines: [
          expect.objectContaining({
            category: 'purchase',
            description: 'ورق',
            amount: 100,
            file,
          }),
        ],
      }),
      expect.any(Object)
    )
  })
})
