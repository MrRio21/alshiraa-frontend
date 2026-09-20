import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { TransportOrderFinanceExpensesPanel } from './TransportOrderFinanceExpensesPanel'

vi.mock('../../hooks/useTransportTrips', () => ({
  useTransportTrips: () => ({
    data: {
      data: [
        {
          id: 44,
          trip_number: 'TRP-44',
          transport_order_id: 12,
          status: 'in_transit',
          execution_mode: 'internal',
          execution_type: 'company',
          currency_code: 'SAR',
        },
      ],
    },
    isLoading: false,
    error: null,
  }),
}))

vi.mock('../../hooks/useTransportExpenses', () => ({
  useTransportExpenses: () => ({
    data: {
      data: [
        {
          id: 9,
          transport_trip_id: 44,
          expense_type: 'fuel',
          amount: 75.5,
          currency_code: 'SAR',
          expense_date: '2026-09-19',
          status: 'approved',
          receipt_exists: true,
        },
      ],
    },
    isLoading: false,
    error: null,
  }),
  useViewTransportExpenseReceipt: () => ({ mutate: vi.fn(), isPending: false, variables: undefined }),
  useUploadTransportExpenseReceipt: () => ({ mutate: vi.fn(), isPending: false, variables: undefined }),
}))

describe('TransportOrderFinanceExpensesPanel', () => {
  it('lists trip expenses in a compact financial view', () => {
    seedAuthUser({
      permissions: ['transport-trips.index', 'transport-expenses.index', 'transport-expenses.show'],
    })
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <TransportOrderFinanceExpensesPanel orderId={12} currencyCode="SAR" />
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(screen.getByTestId('order-finance-expenses')).toBeInTheDocument()
    expect(screen.getByText('TRP-44')).toBeInTheDocument()
    expect(screen.getByText('نقل داخلي')).toBeInTheDocument()
    expect(screen.getByTestId('trip-finance-expenses')).toBeInTheDocument()
    expect(screen.getByText('وقود')).toBeInTheDocument()
    expect(screen.getByText('مستند')).toBeInTheDocument()
  })
})
