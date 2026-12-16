import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { financialReportsService } from '../../api/financialReportsService'
import { accountsService } from '../../api/accountsService'
import type {
  AccountLedgerReport,
  BalanceSheetReport,
  FinancialReportOption,
  IncomeStatementReport,
  TrialBalanceReport,
} from '../../types/financialReport.type'
import { FinancialReportsPage } from './FinancialReportsPage'
import { pickOption } from '@/test/pickOption'

const REPORTS: FinancialReportOption[] = [
  { key: 'trial-balance', label: 'ميزان المراجعة', party: null, period: 'range', party_optional: true, parties_option: true },
  { key: 'income-statement', label: 'قائمة الدخل', party: null, period: 'range', party_optional: true },
  { key: 'balance-sheet', label: 'الميزانية', party: null, period: 'as_of', party_optional: true, parties_option: true },
  { key: 'account-ledger', label: 'دفتر الأستاذ', party: 'account', period: 'range', party_optional: false },
]

const zero = { opening_debit: '0.00', opening_credit: '0.00', debit: '0.00', credit: '0.00', closing_debit: '0.00', closing_credit: '0.00' }

const trial: TrialBalanceReport = {
  report: 'trial-balance', from: '2026-12-01', to: '2026-12-31', show_parties: true,
  sections: [{
    code: '1', name: 'الأصول', type: 'asset',
    groups: [{
      code: '1001', name: 'الأصول المتداولة',
      rows: [{
        account_id: 5, code: '1001002', name: 'العملاء', ...zero, debit: '115.00', closing_debit: '115.00',
        parties: [{ party_id: 7, name: 'عميل الميزان', ...zero, debit: '115.00', closing_debit: '115.00' }],
      }],
      totals: { ...zero, debit: '115.00', closing_debit: '115.00' },
    }],
    totals: { ...zero, debit: '115.00', closing_debit: '115.00' },
  }],
  totals: { ...zero, debit: '115.00', credit: '115.00', closing_debit: '115.00', closing_credit: '115.00' },
}

function renderPage() {
  seedAuthUser({ roles: ['accounts'], permissions: REPORTS.map((report) => `financial-reports.${report.key}`) })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter><FinancialReportsPage /></MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('ledger reports', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(financialReportsService, 'available').mockResolvedValue(REPORTS)
    vi.spyOn(accountsService, 'options').mockResolvedValue([{ id: 11, code: '1001001', name: 'الخزينة الرئيسية', name_ar: 'الخزينة الرئيسية', name_en: null, kind: 'cash_box' }])
  })

  it('runs the trial balance with no party, and splits the party accounts when asked', async () => {
    const run = vi.spyOn(financialReportsService, 'run').mockResolvedValue(trial)
    const user = userEvent.setup()
    renderPage()

    const filters = await screen.findByTestId('financial-report-filters')
    await within(filters).findByLabelText('التقرير')
    expect(within(filters).queryByText('الحساب')).not.toBeInTheDocument()
    await user.click(within(filters).getByLabelText('إظهار العملاء والموردين والناقلين'))
    await user.click(within(filters).getByRole('button', { name: 'عرض' }))

    await waitFor(() => expect(run).toHaveBeenCalledWith('trial-balance', expect.objectContaining({ show_parties: 1 })))
    expect(run.mock.calls[0][1]).not.toHaveProperty('party_id')
    const result = await screen.findByTestId('trial-balance-result')
    expect(within(result).getByText('عميل الميزان')).toBeInTheDocument()
    expect(within(result).queryByText(/غير متوازن/)).not.toBeInTheDocument()
  })

  it('shows the net profit of the income statement and the balance check of the balance sheet', async () => {
    const income: IncomeStatementReport = {
      report: 'income-statement', from: '2026-12-01', to: '2026-12-31',
      revenue: [{ code: '4001', name: 'إيرادات النقل', rows: [{ account_id: 9, code: '4001001', name: 'إيراد النقل', amount: '100.00' }], totals: { amount: '100.00' } }],
      expenses: [], total_revenue: '100.00', total_expenses: '30.00', net_profit: '70.00',
    }
    const sheet: BalanceSheetReport = {
      report: 'balance-sheet', as_of: '2026-12-14', show_parties: false,
      assets: [], liabilities: [], equity: [], unclosed_profit: '70.00',
      total_assets: '1085.00', total_liabilities: '15.00', total_equity: '1070.00', total_liabilities_equity: '1085.00', balanced: true,
    }
    vi.spyOn(financialReportsService, 'run').mockImplementation(async (key) => (key === 'income-statement' ? income : sheet))
    const user = userEvent.setup()
    renderPage()

    const filters = await screen.findByTestId('financial-report-filters')
    await within(filters).findByLabelText('التقرير')
    await user.selectOptions(within(filters).getByLabelText('التقرير'), 'income-statement')
    expect(within(filters).queryByLabelText('إظهار العملاء والموردين والناقلين')).not.toBeInTheDocument()
    await user.click(within(filters).getByRole('button', { name: 'عرض' }))
    expect(within(await screen.findByTestId('net-profit')).getByText(/70/)).toBeInTheDocument()

    await user.selectOptions(within(filters).getByLabelText('التقرير'), 'balance-sheet')
    expect(within(filters).getByLabelText('حتى تاريخ')).toBeInTheDocument()
    await user.click(within(filters).getByRole('button', { name: 'عرض' }))
    const result = await screen.findByTestId('balance-sheet-result')
    expect(within(result).getByText('أرباح لم تُقفل بعد')).toBeInTheDocument()
    expect(within(result).getByText('الأصول = الخصوم + حقوق الملكية')).toBeInTheDocument()
  })

  it('needs an account for the ledger, then lists its movements', async () => {
    const ledger: AccountLedgerReport = {
      report: 'account-ledger', party: { id: 11, name: 'الخزينة الرئيسية', code: '1001001' }, from: '2026-12-01', to: '2026-12-31',
      normal: 'debit', opening: '0.00',
      lines: [{ date: '2026-12-14', document: 'أرصدة افتتاحية', number: '—', description: null, debit: '1000.00', credit: '0.00', balance: '1000.00' }],
      total_debit: '1000.00', total_credit: '0.00', closing: '1000.00',
    }
    const run = vi.spyOn(financialReportsService, 'run').mockResolvedValue(ledger)
    const user = userEvent.setup()
    renderPage()

    const filters = await screen.findByTestId('financial-report-filters')
    await within(filters).findByLabelText('التقرير')
    await user.selectOptions(within(filters).getByLabelText('التقرير'), 'account-ledger')
    await user.click(within(filters).getByRole('button', { name: 'عرض' }))
    expect(await within(filters).findByText('اختر الحساب')).toBeInTheDocument()
    expect(run).not.toHaveBeenCalled()

    await pickOption(user, await waitFor(() => { const el = document.getElementById('fr-account'); if (!el) throw new Error('not yet'); return el }), '11')
    await user.click(within(filters).getByRole('button', { name: 'عرض' }))
    await waitFor(() => expect(run).toHaveBeenCalledWith('account-ledger', expect.objectContaining({ party_id: 11 })))
    expect(within(await screen.findByTestId('ledger-result')).getByText('أرصدة افتتاحية')).toBeInTheDocument()
  })
})
