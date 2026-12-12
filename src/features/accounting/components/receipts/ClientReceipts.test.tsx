import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { clientReceiptsService } from '../../api/clientReceiptsService'
import type { ClientReceipt } from '../../types/clientReceipt.type'
import { ClientReceiptFormPage } from './ClientReceiptFormPage'

vi.mock('@/features/clients/components/ClientSelect', () => ({
  ClientSelect: ({ onChange }: { onChange: (id: number | null) => void }) => (
    <button type="button" onClick={() => onChange(7)}>pick-client</button>
  ),
}))

vi.mock('../expenses/AccountSelect', () => ({
  AccountSelect: ({ onChange }: { onChange: (id: number | null) => void }) => (
    <button type="button" onClick={() => onChange(3)}>pick-account</button>
  ),
}))

const saved = { id: 1, number: 'RV-000001' } as ClientReceipt

function renderAt(path: string) {
  seedAuthUser({ roles: ['accounts'], permissions: ['client-receipts.index', 'client-receipts.store', 'client-receipts.update', 'client-receipts.cancel'] })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/accounting/client-receipts/new" element={<ClientReceiptFormPage />} />
          <Route path="/accounting/client-receipts" element={<p>receipts-list</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('client receipts', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(clientReceiptsService, 'openInvoices').mockResolvedValue({
      deposit_balance: '300.00',
      invoices: [
        { id: 11, number: 'CI-000011', invoice_date: '2026-12-01', shipment: 'GST1', balance_total: '1150.00', collected_amount: '150.00', remaining_amount: '1000.00' },
        { id: 12, number: 'CI-000012', invoice_date: '2026-12-05', shipment: 'GST2', balance_total: '575.00', collected_amount: '0.00', remaining_amount: '575.00' },
      ],
    })
  })

  it('opened from an invoice, its remaining amount is filled in; one receipt can take several invoices', async () => {
    const user = userEvent.setup()
    const add = vi.spyOn(clientReceiptsService, 'add').mockResolvedValue(saved)
    renderAt('/accounting/client-receipts/new?client_id=7&invoice_id=11')

    expect(await screen.findByLabelText('المبلغ على CI-000011')).toHaveValue('1000.00')
    await user.type(screen.getByLabelText('المبلغ على CI-000012'), '75')
    await user.click(screen.getByText('pick-account'))
    await user.click(screen.getByRole('button', { name: 'حفظ السند' }))

    await waitFor(() => expect(add).toHaveBeenCalled())
    expect(add.mock.calls[0][0]).toMatchObject({
      client_id: 7,
      source: 'cash',
      cash_account_id: 3,
      allocations: [
        { client_invoice_id: 11, amount: 1000 },
        { client_invoice_id: 12, amount: 75 },
      ],
    })
    expect(await screen.findByText('receipts-list')).toBeInTheDocument()
  })

  it('never more than what is left on an invoice, nor more than the deposit balance', async () => {
    const user = userEvent.setup()
    const add = vi.spyOn(clientReceiptsService, 'add').mockResolvedValue(saved)
    renderAt('/accounting/client-receipts/new?client_id=7')

    await user.type(await screen.findByLabelText('المبلغ على CI-000012'), '600')
    await user.click(screen.getByText('pick-account'))
    await user.click(screen.getByRole('button', { name: 'حفظ السند' }))
    expect(await screen.findByText(/أكبر من المتبقي/)).toBeInTheDocument()

    await user.clear(screen.getByLabelText('المبلغ على CI-000012'))
    await user.type(screen.getByLabelText('المبلغ على CI-000012'), '400')
    await user.click(screen.getByRole('radio', { name: /من رصيد أمانات العميل/ }))
    expect(screen.getByTestId('receipt-deposit-balance')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'حفظ السند' }))
    expect(await screen.findByText(/أكبر من رصيد الأمانات/)).toBeInTheDocument()
    expect(add).not.toHaveBeenCalled()
  })
})
