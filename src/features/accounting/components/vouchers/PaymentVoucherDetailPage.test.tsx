import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import * as downloads from '@/lib/authorizedDownload'
import { paymentVouchersService } from '../../api/paymentVouchersService'
import type { PaymentVoucher } from '../../types/paymentVoucher.type'
import type { PaySlip } from '../../types/paySlip.type'
import { PaymentVoucherDetailPage } from './PaymentVoucherDetailPage'

const voucher: PaymentVoucher = {
  id: 9, number: 'PV-000009', type: 'salary', voucher_date: '2026-12-31', amount: '1600.00',
  cash_account: { id: 11, code: '1001', name_ar: 'الخزينة الرئيسية', name_en: null }, description: null,
  party: { id: 3, name_ar: 'سعيد', name_en: null }, carrier_id: null, supplier_id: null, employee_id: 3, driver_id: 4,
  salary_month: '2026-12', payroll_run_id: 2, expense_account: null, has_attachment: false, attachment_name: null,
  journal_entry: { id: 1, entry_number: 'JE-000001', status: 'posted' }, status: 'active', cancelled_at: null, created_at: null,
}

const slip: PaySlip = {
  voucher_id: 9, number: 'PV-000009', type: 'salary', status: 'active', voucher_date: '2026-12-31', month: '2026-12', payroll_run_id: 2,
  cash_account: 'الخزينة الرئيسية', description: null, person: { name: 'سعيد', number: 'EMP-0003' },
  basic_salary: '1000.00',
  additions: [{ date: '2026-12-05', title: 'بدل انتقال', amount: '300.00', notes: 'ديسمبر' }],
  deductions: [{ date: '2026-12-07', title: 'غياب', amount: '100.00', notes: null }],
  additions_total: '300.00', deductions_total: '100.00', salary_amount: '1200.00',
  allowance_amount: '600.00',
  allowance_trips: [{ date: '2026-12-03', trip_number: 'TRP-1', from: 'جدة', to: 'الرياض', description: null, amount: '600.00' }],
  advance_deduction: '200.00',
  advance_installments: [{ advance_number: 'ADV-000001', request_date: '2026-11-20', sequence: 1, installments_count: 2, due_month: '2026-12', amount: '200.00' }],
  net: '1600.00',
}

function renderPage(permissions: string[]) {
  seedAuthUser({ roles: ['accounts'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/accounting/payment-vouchers/9']}>
        <Routes>
          <Route path="/accounting/payment-vouchers/:voucherId" element={<PaymentVoucherDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('payment voucher details', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(paymentVouchersService, 'get').mockResolvedValue(voucher)
  })

  it('shows every line of the slip with its date, no journal entry, and prints the slip or its run', async () => {
    vi.spyOn(paymentVouchersService, 'slip').mockResolvedValue(slip)
    const download = vi.spyOn(downloads, 'downloadAuthorizedFile').mockResolvedValue(new Blob(['%PDF']))
    vi.spyOn(downloads, 'openBlobInNewTab').mockImplementation(() => undefined)
    const user = userEvent.setup()
    renderPage(['payment-vouchers.index', 'payment-vouchers.salary', 'prices.view'])

    const details = await screen.findByTestId('pay-slip')
    expect(within(details).getByText(/بدل انتقال/)).toBeInTheDocument()
    expect(within(details).getByText('2026-12-05')).toBeInTheDocument()
    expect(within(details).getByText(/غياب/)).toBeInTheDocument()
    expect(within(details).getByText('TRP-1')).toBeInTheDocument()
    expect(within(details).getByText('جدة ← الرياض')).toBeInTheDocument()
    expect(within(details).getByText('ADV-000001')).toBeInTheDocument()
    expect(within(details).getByText('2026-11-20')).toBeInTheDocument()
    expect(screen.queryByText('JE-000001')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /طباعة القسيمة/ }))
    expect(download).toHaveBeenLastCalledWith('/accounting/payment-vouchers/9/slip/pdf', undefined)
    await user.click(screen.getByRole('button', { name: /الدفعة مجمعة/ }))
    expect(download).toHaveBeenLastCalledWith('/accounting/payroll/runs/2/pdf', { mode: 'summary' })
    await user.click(screen.getByRole('button', { name: /الدفعة تفصيلي/ }))
    expect(download).toHaveBeenLastCalledWith('/accounting/payroll/runs/2/pdf', { mode: 'detailed' })
  })

  it('without prices.view there is no slip and no print', async () => {
    const slipCall = vi.spyOn(paymentVouchersService, 'slip')
    renderPage(['payment-vouchers.index', 'payment-vouchers.salary'])

    expect(await screen.findByText('PV-000009')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /طباعة/ })).not.toBeInTheDocument()
    expect(slipCall).not.toHaveBeenCalled()
  })
})
