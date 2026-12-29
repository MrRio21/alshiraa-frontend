import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { yardAccountingService } from '../../api/yardAccountingService'
import { accountsService } from '../../api/accountsService'
import { payrollService, yardPayrollService } from '../../api/payrollService'
import type { PayrollLine } from '../../types/payroll.type'
import { PayrollPage } from './PayrollPage'
import { pickOption } from '@/test/pickOption'

function line(id: number, name: string, net: string, extra: Partial<PayrollLine> = {}): PayrollLine {
  return {
    employee_id: id, employee_number: `EMP-${id}`, name, driver_id: null, compensation_type: null,
    basic: net, additions: '0.00', deductions: '0.00', salary: net, allowance: '0.00',
    advance_due: '0.00', advance_deduction: '0.00', advance_carried: '0.00', net, paid_voucher: null, payable: Number(net) > 0, ...extra,
  }
}

describe('PayrollPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    seedAuthUser({ roles: ['accounts'], permissions: ['payment-vouchers.salary', 'prices.view'] })
    vi.spyOn(accountsService, 'options').mockResolvedValue([
      { id: 11, code: '1001001001001', name: '1001001001001 — الخزينة الرئيسية', name_ar: 'الخزينة الرئيسية', name_en: null, kind: 'cash_box' },
    ])
    vi.spyOn(payrollService, 'preview').mockResolvedValue({
      month: '2026-12',
      allowance_with_salary: true,
      deduction_source: 'both',
      totals: { salary: '0', allowance: '0', advance_deduction: '0', net: '0', payable_net: '0' },
      lines: [
        line(1, 'أحمد', '3000.00'),
        line(2, 'سعيد', '2000.00', { advance_deduction: '500.00', advance_carried: '200.00' }),
        line(3, 'خالد', '1000.00', { paid_voucher: { id: 40, number: 'PV-000040', amount: '1000.00' }, payable: false }),
        line(4, 'منى', '0.00', { missing_contract: true, payable: false }),
      ],
    })
  })

  it('pays all payable employees at once; a paid one cannot be chosen', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const pay = vi.spyOn(payrollService, 'pay').mockResolvedValue({ id: 1, number: 'PR-000001', month: '2026-12', vouchers_count: 2, total: '5000.00' })
    const user = userEvent.setup()
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter>
          <PayrollPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(await screen.findByText('PV-000040')).toBeInTheDocument()
    expect(screen.getByLabelText('خالد')).toBeDisabled()
    expect(screen.getByText(/يُرحَّل/)).toBeInTheDocument()
    // Paid a salary without a contract in force: flagged and cannot be chosen.
    expect(screen.getByTestId('no-contract-4')).toHaveTextContent('لا يوجد عقد ساري')
    expect(screen.getByLabelText('منى')).toBeDisabled()

    await user.click(screen.getByLabelText('تحديد الكل'))
    await pickOption(user, await screen.findByLabelText('دُفع من'), '11')
    await user.click(screen.getByRole('button', { name: 'صرف المحدد' }))

    await waitFor(() => expect(pay).toHaveBeenCalled())
    expect(pay.mock.calls[0][0]).toMatchObject({ cash_account_id: 11, employee_ids: [1, 2] })
  })

  it('pays a yard’s employees from the yards’ accounts; what transport paid does not open here', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    seedAuthUser({ roles: ['yard-accountant'], permissions: ['yard-vouchers.salary'] })
    vi.spyOn(yardAccountingService, 'options').mockResolvedValue({
      yards: [{ id: 3, name_ar: 'ساحة جدة', name_en: null }], cash_accounts: [{ id: 9, code: '9', name: 'خزنة الساحة', name_ar: 'خزنة الساحة', name_en: null, kind: 'cash_box' }],
      expense_accounts: [], suppliers: [], purchase_tax_rate: 15, vat_registered: true,
    })
    const preview = vi.spyOn(yardPayrollService, 'preview').mockResolvedValue({
      month: '2026-12', allowance_with_salary: true, deduction_source: 'both',
      totals: { salary: '0', allowance: '0', advance_deduction: '0', net: '0', payable_net: '0' },
      lines: [line(1, 'أحمد', '3000.00'), line(2, 'سعيد', '1000.00', { paid_voucher: { id: 40, number: 'PV-000040', amount: '1000.00', yard_id: null }, payable: false })],
    })
    vi.spyOn(yardPayrollService, 'runs').mockResolvedValue([])
    const transport = vi.spyOn(payrollService, 'pay')
    const pay = vi.spyOn(yardPayrollService, 'pay').mockResolvedValue({ id: 1, number: 'PR-000001', month: '2026-12', vouchers_count: 1, total: '3000.00' })
    const user = userEvent.setup()
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter>
          <PayrollPage side="yards" />
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(await screen.findByText('PV-000040')).toBeInTheDocument()
    expect(preview.mock.calls[0][1]).toBe(3)
    expect(screen.queryByRole('link', { name: 'PV-000040' })).not.toBeInTheDocument()
    await user.click(screen.getByLabelText('أحمد'))
    await pickOption(user, await screen.findByLabelText('دُفع من'), '9')
    await user.click(screen.getByRole('button', { name: 'صرف المحدد' }))
    await waitFor(() => expect(pay).toHaveBeenCalled())
    expect(pay.mock.calls[0][0]).toMatchObject({ yard_id: 3, cash_account_id: 9, employee_ids: [1] })
    expect(transport).not.toHaveBeenCalled()
  })

  it('says how many yard employees wait for their yard', async () => {
    vi.spyOn(payrollService, 'preview').mockResolvedValue({
      month: '2026-12', allowance_with_salary: true, deduction_source: 'both', paid_by_yards: 2, lines: [],
      totals: { salary: '0', allowance: '0', advance_deduction: '0', net: '0', payable_net: '0' },
    })
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter>
          <PayrollPage />
        </MemoryRouter>
      </QueryClientProvider>
    )
    expect(await screen.findByTestId('paid-by-yards')).toHaveTextContent('2')
  })
})
