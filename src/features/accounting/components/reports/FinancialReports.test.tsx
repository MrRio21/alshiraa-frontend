import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { pickOption } from '@/test/pickOption'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { financialReportsService } from '../../api/financialReportsService'
import type { AgingReport, FinancialReportOption, StatementReport } from '../../types/financialReport.type'
import { FinancialReportsPage } from './FinancialReportsPage'

vi.mock('@/features/clients/components/ClientSelect', () => ({
  ClientSelect: ({ onChange }: { onChange: (id: number | null) => void }) => (
    <button type="button" onClick={() => onChange(7)}>pick-client</button>
  ),
}))

const REPORTS: FinancialReportOption[] = [
  { key: 'client-statement', label: 'كشف حساب عميل', party: 'client', period: 'range', party_optional: false },
  { key: 'client-aging', label: 'أعمار ديون العملاء', party: 'client', period: 'as_of', party_optional: true },
  { key: 'driver-statement', label: 'كشف حساب سائق', party: 'driver', period: 'range', party_optional: false },
]

const statement: StatementReport = {
  report: 'client-statement',
  party: { id: 7, name: 'عميل تجريبي', code: 'C-7' },
  from: '2026-12-01',
  to: '2026-12-13',
  normal: 'debit',
  opening: '115.00',
  lines: [{ date: '2026-12-02', document: 'فاتورة مبيعات', number: 'CI-000002', shipment: 'GST2', description: null, debit: '1150.00', credit: '0.00', balance: '1265.00' }],
  total_debit: '1150.00',
  total_credit: '0.00',
  closing: '1265.00',
  deposits_balance: '0.00',
}

const aging: AgingReport = {
  report: 'client-aging',
  party: null,
  as_of: '2026-12-13',
  buckets: ['days_90', 'days_180', 'days_360', 'over_360'],
  rows: [{ party_id: 7, code: null, name: 'عميل تجريبي', balance: '500.00', not_due: '100.00', days_90: '400.00', days_180: '0.00', days_360: '0.00', over_360: '0.00' }],
  totals: { balance: '500.00', not_due: '100.00', days_90: '400.00', days_180: '0.00', days_360: '0.00', over_360: '0.00' },
}

function renderPage() {
  seedAuthUser({ roles: ['accounts'], permissions: ['financial-reports.client-statement', 'financial-reports.client-aging', 'financial-reports.driver-statement'] })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <FinancialReportsPage />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('financial reports page', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(financialReportsService, 'available').mockResolvedValue(REPORTS)
  })

  it('a statement needs its party, then shows the movements with the running balance', async () => {
    const user = userEvent.setup()
    const run = vi.spyOn(financialReportsService, 'run').mockResolvedValue(statement)
    renderPage()

    expect(await screen.findByLabelText('التقرير')).toHaveTextContent('كشف حساب عميل')
    await user.click(screen.getByRole('button', { name: 'عرض' }))
    expect(screen.getByText('اختر العميل')).toBeInTheDocument()
    expect(run).not.toHaveBeenCalled()

    await user.click(screen.getByText('pick-client'))
    await user.click(screen.getByRole('button', { name: 'عرض' }))

    await waitFor(() => expect(run).toHaveBeenCalled())
    expect(run.mock.calls[0][0]).toBe('client-statement')
    expect(run.mock.calls[0][1]).toMatchObject({ party_id: 7 })
    const result = await screen.findByTestId('statement-result')
    expect(within(result).getByText('CI-000002')).toBeInTheDocument()
    expect(within(result).getByText('رصيد أول المدة')).toBeInTheDocument()
  })

  it('the aging runs on one day, for every client when none is picked', async () => {
    const user = userEvent.setup()
    const run = vi.spyOn(financialReportsService, 'run').mockResolvedValue(aging)
    renderPage()

    await pickOption(user, await screen.findByLabelText('التقرير'), 'client-aging')
    expect(screen.getByLabelText('حتى تاريخ')).toBeInTheDocument()
    expect(screen.queryByLabelText('من')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'عرض' }))

    await waitFor(() => expect(run).toHaveBeenCalled())
    expect(run.mock.calls[0][0]).toBe('client-aging')
    expect(run.mock.calls[0][1]).toMatchObject({ party_id: null })
    expect(run.mock.calls[0][1]).toHaveProperty('as_of')
    const result = await screen.findByTestId('aging-result')
    expect(within(result).getByText('أكثر من 360 يوم')).toBeInTheDocument()
    expect(within(result).getByText('عميل تجريبي')).toBeInTheDocument()
  })

  it('the driver statement is run for the driver picked from the drivers list', async () => {
    const user = userEvent.setup()
    vi.spyOn(financialReportsService, 'drivers').mockResolvedValue([
      { id: 3, name: 'DRV-003 — سعيد العتيبي', name_en: null },
      { id: 4, name: 'DRV-004 — خالد', name_en: null },
    ])
    const run = vi.spyOn(financialReportsService, 'run').mockResolvedValue({
      ...statement,
      report: 'driver-statement',
      party: { id: 3, name: 'سعيد العتيبي', code: 'DRV-003' },
      normal: 'credit',
      opening: '0.00',
      lines: [{ date: '2026-12-02', document: 'فاتورة مبيعات', number: 'CI-000009', shipment: 'GST9', description: 'رد السائق', debit: '0.00', credit: '300.00', balance: '300.00' }],
      deposits_balance: null,
    })
    renderPage()

    await pickOption(user, await screen.findByLabelText('التقرير'), 'driver-statement')
    await user.click(screen.getByRole('button', { name: 'عرض' }))
    expect(screen.getByText('اختر السائق')).toBeInTheDocument()

    await pickOption(user, document.getElementById('fr-driver') as HTMLElement, 3)
    await user.click(screen.getByRole('button', { name: 'عرض' }))

    await waitFor(() => expect(run).toHaveBeenCalled())
    expect(run.mock.calls[0][0]).toBe('driver-statement')
    expect(run.mock.calls[0][1]).toMatchObject({ party_id: 3 })
    const result = await screen.findByTestId('statement-result')
    expect(within(result).getByText('CI-000009')).toBeInTheDocument()
  })
})
