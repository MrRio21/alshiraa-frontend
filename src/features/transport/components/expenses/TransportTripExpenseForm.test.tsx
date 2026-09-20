import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { TransportTripExpenseForm } from './TransportTripExpenseForm'
import type { TransportTrip } from '../../types/transportTrip.type'

const { createExpense, uploadReceipt } = vi.hoisted(() => ({
  createExpense: vi.fn(),
  uploadReceipt: vi.fn(),
}))

vi.mock('../../hooks/useTransportExpenses', () => ({
  useTransportExpenses: () => ({ data: { data: [] } }),
  useCreateTransportExpense: () => ({ mutateAsync: createExpense, isPending: false }),
  useUploadTransportExpenseReceipt: () => ({ mutateAsync: uploadReceipt, isPending: false }),
}))

const internalTrip = {
  id: 7,
  execution_mode: 'internal',
  execution_type: 'company',
} as Pick<TransportTrip, 'id' | 'execution_mode' | 'execution_type'>

function renderForm(trip = internalTrip) {
  seedAuthUser({
    roles: ['transport'],
    permissions: ['transport-expenses.store', 'transport-expenses.update'],
  })
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <TransportTripExpenseForm trip={trip} orderId={10} currencyCode="SAR" />
    </QueryClientProvider>
  )
}

describe('TransportTripExpenseForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    createExpense.mockResolvedValue({ id: 44 })
    uploadReceipt.mockResolvedValue({ id: 44 })
  })

  it('saves an internal trip expense with a receipt', async () => {
    const user = userEvent.setup()
    const file = new File(['receipt'], 'fuel.pdf', { type: 'application/pdf' })
    renderForm()
    await user.selectOptions(screen.getByTestId('trip-expense-type'), 'fuel')
    await user.type(screen.getByTestId('trip-expense-amount'), '80')
    await user.upload(screen.getByTestId('trip-expense-receipt'), file)
    await user.click(screen.getByTestId('trip-expense-submit'))
    await waitFor(() => expect(createExpense).toHaveBeenCalledTimes(1))
    expect(createExpense).toHaveBeenCalledWith(
      expect.objectContaining({
        tripId: 7,
        data: expect.objectContaining({
          expense_type: 'fuel',
          amount: 80,
          currency_code: 'SAR',
        }),
      })
    )
    expect(uploadReceipt).toHaveBeenCalledWith(
      expect.objectContaining({
        tripId: 7,
        expenseId: 44,
        file,
      })
    )
  })
})
