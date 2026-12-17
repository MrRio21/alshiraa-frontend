import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { formatAmount } from '../shared/formatAmount'
import { clientDepositsService } from '../../api/clientDepositsService'
import { accountsService } from '../../api/accountsService'
import type { ClientDeposit } from '../../types/clientDeposit.type'
import { ClientReceiptsListPage } from '../receipts/ClientReceiptsListPage'
import { ClientReceiptFormPage } from '../receipts/ClientReceiptFormPage'
import { LegacyDepositRedirect } from '../receipts/LegacyReceiptRedirects'
import { pickOption } from '@/test/pickOption'

vi.mock('../shared/ClientSearchSelect', () => ({
  ClientSearchSelect: ({ value, onChange }: { value: number | null; onChange: (id: number | null) => void }) => (
    <select data-testid="client-select" value={value ?? ''} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}>
      <option value="">—</option>
      <option value="1">عميل</option>
    </select>
  ),
}))

const receipt: ClientDeposit = {
  id: 9,
  number: 'RV-000001',
  type: 'receipt',
  client_id: 1,
  client: { id: 1, name_ar: 'عميل', name_en: null },
  deposit_date: '2026-12-10',
  amount: '1000.00',
  cash_account: { id: 11, code: '1001001001001', name_ar: 'الخزينة الرئيسية', name_en: null },
  description: 'أمانة',
  has_attachment: false,
  attachment_name: null,
  journal_entry: { id: 1, entry_number: 'JE-000001', status: 'posted' },
  status: 'active',
  cancelled_at: null,
  created_at: '',
}

function renderAt(path: string, permissions: string[]) {
  seedAuthUser({ roles: ['accounts'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/accounting/client-receipts" element={<ClientReceiptsListPage />} />
          <Route path="/accounting/client-receipts/new" element={<ClientReceiptFormPage />} />
          <Route path="/accounting/client-deposits" element={<LegacyDepositRedirect to="list" />} />
          <Route path="/accounting/client-deposits/new" element={<LegacyDepositRedirect to="new" />} />
          <Route path="/accounting/payment-vouchers/new" element={<p>voucher form</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('client deposits', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(clientDepositsService, 'list').mockResolvedValue({
      data: [receipt],
      meta: { current_page: 1, last_page: 1, per_page: 15, total: 1, from: 1, to: 1 },
    } as never)
    vi.spyOn(clientDepositsService, 'balance').mockResolvedValue('1000.00')
    vi.spyOn(accountsService, 'options').mockResolvedValue([
      { id: 11, code: '1001001001001', name: '1001001001001 — الخزينة الرئيسية', name_ar: 'الخزينة الرئيسية', name_en: null, kind: 'cash_box' },
    ])
  })

  it('lists deposits with edit and cancel actions by permission', async () => {
    renderAt('/accounting/client-receipts?tab=deposits', ['client-deposits.index', 'client-deposits.store', 'client-deposits.update', 'client-deposits.cancel', 'prices.view'])

    expect(await screen.findByText('RV-000001')).toBeInTheDocument()
    expect(screen.getByLabelText('تعديل RV-000001')).toBeInTheDocument()
    expect(screen.getByLabelText('إلغاء RV-000001')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /سند قبض جديد/ })).toBeInTheDocument()
  })

  it('shows the summary of the filtered active deposits above the list', async () => {
    vi.spyOn(clientDepositsService, 'list').mockResolvedValue({
      data: [receipt],
      meta: { current_page: 1, last_page: 1, per_page: 15, total: 1, from: 1, to: 1 },
      summary: { active_count: 3, received: '700.00', refunded: '150.00', net: '550.00' },
    } as never)
    renderAt('/accounting/client-receipts?tab=deposits', ['client-deposits.index', 'prices.view'])

    expect(await screen.findByTestId('summary-received')).toHaveTextContent('700.00')
    expect(screen.getByTestId('summary-refunded')).toHaveTextContent('150.00')
    expect(screen.getByTestId('summary-net')).toHaveTextContent('550.00')
    expect(screen.getByTestId('summary-count')).toHaveTextContent('3')
  })

  it('hides actions without their permissions', async () => {
    renderAt('/accounting/client-receipts?tab=deposits', ['client-deposits.index'])

    expect(await screen.findByText('RV-000001')).toBeInTheDocument()
    expect(screen.queryByLabelText('تعديل RV-000001')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /سند قبض جديد/ })).not.toBeInTheDocument()
  })

  it('creates a receipt and shows the client balance', async () => {
    const add = vi.spyOn(clientDepositsService, 'add').mockResolvedValue(receipt)
    const user = userEvent.setup()
    renderAt('/accounting/client-deposits/new?type=receipt', ['client-deposits.index', 'client-deposits.store', 'prices.view'])

    await user.selectOptions(screen.getByTestId('client-select'), '1')
    expect(await screen.findByTestId('deposit-balance')).toHaveTextContent(formatAmount('1000.00'))
    await waitFor(() => expect(screen.getByLabelText(/استُلم في/)).not.toBeDisabled())
    await pickOption(user, await screen.findByLabelText(/استُلم في/), '11')
    await user.type(screen.getByLabelText(/المبلغ/), '500')
    await user.click(screen.getByRole('button', { name: 'حفظ السند' }))

    await waitFor(() => expect(add).toHaveBeenCalled())
    expect(add.mock.calls[0][0]).toBe('receipt')
    expect(add.mock.calls[0][1]).toMatchObject({ client_id: 1, amount: 500, cash_account_id: 11 })
  })

  it('editing a receipt opens a popup; an old refund (RF-) is cancelled, not edited; a refund is a payment voucher', async () => {
    const refund: ClientDeposit = { ...receipt, id: 10, number: 'RF-000001', type: 'refund', amount: '200.00' }
    vi.spyOn(clientDepositsService, 'list').mockResolvedValue({
      data: [receipt, refund],
      meta: { current_page: 1, last_page: 1, per_page: 15, total: 2, from: 1, to: 2 },
    } as never)
    const user = userEvent.setup()
    renderAt('/accounting/client-receipts?tab=deposits', ['client-deposits.index', 'client-deposits.store', 'client-deposits.update', 'client-deposits.cancel', 'payment-vouchers.deposit-refund', 'prices.view'])

    expect(await screen.findByText('RF-000001')).toBeInTheDocument()
    expect(screen.queryByLabelText('تعديل RF-000001')).not.toBeInTheDocument()
    expect(screen.getByLabelText('إلغاء RF-000001')).toBeInTheDocument()

    await user.click(screen.getByLabelText('تعديل RV-000001'))
    expect(within(await screen.findByRole('dialog')).getByTestId('client-deposit-form')).toBeInTheDocument()
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'إلغاء' }))

    await user.click(screen.getByRole('button', { name: /رد أمانة/ }))
    expect(await screen.findByText('voucher form')).toBeInTheDocument()
  })

  it('the old refund link opens the payment voucher', async () => {
    renderAt('/accounting/client-deposits/new?type=refund', ['client-deposits.index', 'client-deposits.store'])
    expect(await screen.findByText('voucher form')).toBeInTheDocument()
  })

  it('the deposits are a tab of the receipts page; the old page link lands on it', async () => {
    const user = userEvent.setup()
    renderAt('/accounting/client-deposits', ['client-receipts.index', 'client-deposits.index', 'client-deposits.store'])

    expect(await screen.findByText('RV-000001')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /أمانات العملاء/ })).toHaveAttribute('aria-selected', 'true')
    await user.click(screen.getByRole('button', { name: /سند قبض جديد/ }))
    expect(await screen.findByTestId('client-deposit-form')).toBeInTheDocument()
    expect(screen.getByTestId('receipt-kind-note')).toBeInTheDocument()
  })

  it('without the receipts permission, only the deposits tab is there', async () => {
    renderAt('/accounting/client-receipts', ['client-deposits.index'])
    expect(await screen.findByText('RV-000001')).toBeInTheDocument()
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
  })
})
