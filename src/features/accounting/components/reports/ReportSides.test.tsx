import { beforeEach, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { financialReportsService } from '../../api/financialReportsService'
import type { FinancialReportOption, FinancialReportResult, IncomeStatementReport, StatementReport } from '../../types/financialReport.type'
import { FinancialReportsPage } from './FinancialReportsPage'

const REPORTS: FinancialReportOption[] = [
  { key: 'income-statement', label: 'قائمة الدخل', party: null, period: 'range', party_optional: true, sides: true },
  { key: 'client-statement', label: 'كشف حساب عميل', party: 'client', period: 'range', party_optional: false, sides: true },
]

const income: IncomeStatementReport = {
  report: 'income-statement', from: '2026-12-01', to: '2026-12-31', side: null, yard_id: null,
  revenue: [], expenses: [], total_revenue: '150.00', total_expenses: '40.00', net_profit: '110.00',
  sides: {
    transport: { revenue: '100.00', expenses: '20.00', net_profit: '80.00' },
    yards: { revenue: '50.00', expenses: '5.00', net_profit: '45.00' },
    general: { revenue: '0.00', expenses: '15.00', net_profit: '-15.00' },
  },
}

const statement: StatementReport = {
  report: 'client-statement', party: { id: 7, name: 'عميل', code: null }, from: '2026-12-01', to: '2026-12-31', side: null, yard_id: null,
  normal: 'debit', opening: '0.00', total_debit: '700.00', total_credit: '0.00', closing: '700.00', deposits_balance: null,
  sides: { transport: '500.00', yards: '200.00' },
  lines: [
    { date: '2026-12-02', document: 'فاتورة', number: 'CI-1', shipment: null, description: null, debit: '500.00', credit: '0.00', balance: '500.00', side: 'transport', yard: null },
    { date: '2026-12-03', document: 'فاتورة', number: 'CI-2', shipment: null, description: null, debit: '200.00', credit: '0.00', balance: '700.00', side: 'yards', yard: 'ساحة الميناء' },
  ],
}

function open(path: string, result: FinancialReportResult) {
  seedAuthUser({ roles: ['accounts'], permissions: [] })
  const run = vi.spyOn(financialReportsService, 'run').mockResolvedValue(result)
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}><FinancialReportsPage /></MemoryRouter>
    </QueryClientProvider>,
  )
  return run
}

beforeEach(() => {
  vi.restoreAllMocks()
  vi.spyOn(financialReportsService, 'available').mockResolvedValue(REPORTS)
  vi.spyOn(financialReportsService, 'yards').mockResolvedValue([{ id: 3, name_ar: 'ساحة الميناء', name_en: null }])
})

it('splits the income statement by side, and runs it for one yard', async () => {
  const run = open('/', income)
  const user = userEvent.setup()
  const scope = await screen.findByLabelText('تبع')
  await screen.findByRole('option', { name: 'ساحة الميناء' })
  await user.click(screen.getByRole('button', { name: 'عرض' }))

  expect(await screen.findByTestId('net-profit-transport')).toHaveTextContent('80')
  expect(screen.getByTestId('net-profit-yards')).toHaveTextContent('45')
  expect(screen.getByTestId('net-profit')).toHaveTextContent('110')
  expect(run.mock.calls[0][1]).not.toHaveProperty('side')

  run.mockResolvedValue({ ...income, side: 'yards', yard_id: 3 })
  await user.selectOptions(scope, '3')
  await user.click(screen.getByRole('button', { name: 'عرض' }))
  await waitFor(() => expect(run).toHaveBeenLastCalledWith('income-statement', expect.objectContaining({ yard_id: 3 })))
  await waitFor(() => expect(screen.queryByTestId('net-profit-transport')).not.toBeInTheDocument())
})

it('opens the statement a client page links to, each movement with its side', async () => {
  const run = open('/?report=client-statement&party_id=7', statement)
  const result = await screen.findByTestId('statement-result')
  expect(run.mock.calls[0]).toEqual(['client-statement', expect.objectContaining({ party_id: 7 })])
  expect(within(result).getByText('ساحة الميناء')).toBeInTheDocument()
  expect(within(result).getByTestId('side-transport')).toHaveTextContent('500')
  expect(within(result).getByTestId('side-yards')).toHaveTextContent('200')
  expect(within(result).getByTestId('side-total')).toHaveTextContent('700')
})
