import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { openingBalancesService } from '../../api/openingBalancesService'
import { accountsService } from '../../api/accountsService'
import { serviceExpensesService } from '../../api/serviceExpensesService'
import type { OpeningBalancesOverview } from '../../types/openingBalance.type'
import { OpeningBalancesPage } from './OpeningBalancesPage'
import { pickOption } from '@/test/pickOption'

const overview = (overrides: Partial<OpeningBalancesOverview> = {}): OpeningBalancesOverview => ({
  opening_date: null,
  accounts: [],
  client_invoices: [],
  party_invoices: [],
  deposits: [],
  party_balances: [],
  ...overrides,
})

function renderPage(permissions: string[]) {
  seedAuthUser({ roles: ['accounts'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter><OpeningBalancesPage /></MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('opening balances', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(accountsService, 'options').mockResolvedValue([
      { id: 11, code: '1001001', name: 'الخزينة الرئيسية', kind: 'cash_box' },
      { id: 12, code: '3001', name: 'رأس المال', kind: 'general' },
    ] as never)
    vi.spyOn(serviceExpensesService, 'parties').mockResolvedValue([{ id: 7, name: 'مورد الإطارات' }])
    vi.spyOn(openingBalancesService, 'partyOptions').mockResolvedValue({
      drivers: [{ id: 21, code: 'DRV-1', name_ar: 'سائق أ' }],
      employees: [{ id: 31, code: 'EMP-1', name_ar: 'موظف ب' }],
      yards: [],
    })
  })

  it('picks balance-sheet accounts only and saves debit/credit lines, showing the difference', async () => {
    vi.spyOn(openingBalancesService, 'overview').mockResolvedValue(overview())
    const save = vi.spyOn(openingBalancesService, 'saveAccounts').mockResolvedValue()
    const user = userEvent.setup()
    renderPage(['opening-balances.index', 'opening-balances.manage'])

    expect(await screen.findByTestId('opening-date')).toHaveTextContent('سيُحدد التاريخ مع أول رصيد')
    await waitFor(() => expect(accountsService.options).toHaveBeenCalledWith(
      ['general', 'cash_box', 'bank', 'wallet', 'partner_current'],
      ['asset', 'liability', 'equity'],
    ))
    await pickOption(user, await waitFor(() => { const el = document.getElementById('opening-account-0'); if (!el) throw new Error('not yet'); return el }), '11')
    await user.type(screen.getByLabelText('مدين 1'), '1000')
    expect(within(screen.getByTestId('opening-difference')).getByText(/1,000/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'حفظ أرصدة الحسابات' }))
    await waitFor(() => expect(save).toHaveBeenCalledWith([{ account_id: 11, debit: '1000' }]))
  })

  it('enters a supplier as one balance or an open invoice', async () => {
    vi.spyOn(openingBalancesService, 'overview').mockResolvedValue(overview({ opening_date: '2026-12-14' }))
    const add = vi.spyOn(openingBalancesService, 'add').mockResolvedValue({ id: 1, number: 'PI-000001' })
    const user = userEvent.setup()
    renderPage(['opening-balances.index', 'opening-balances.manage'])

    const form = await screen.findByTestId('opening-party-form')
    await pickOption(user, within(form).getByLabelText('المورد'), '7')
    await user.click(within(form).getByRole('radio', { name: /رصيد واحد/ }))
    expect(within(form).queryByLabelText('رقم فاتورة المورد')).not.toBeInTheDocument()
    await user.type(within(form).getByLabelText('الرصيد'), '500')
    await user.click(within(form).getByRole('button', { name: 'تسجيل الرصيد' }))
    await waitFor(() => expect(add).toHaveBeenCalledWith({ kind: 'parties', party_type: 'supplier', party_id: 7, mode: 'balance', amount: '500' }))

    await user.click(within(form).getByRole('radio', { name: /فواتير مفتوحة/ }))
    expect(form.querySelector('input[type="date"][max="2026-12-14"]')).toBeInTheDocument()
    await user.type(within(form).getByLabelText('رقم فاتورة المورد'), 'INV-77')
    await user.type(within(form).getByLabelText('تاريخ الفاتورة'), '01/11/2026')
    await user.type(within(form).getByLabelText('المتبقي على الفاتورة'), '300')
    await user.click(within(form).getByRole('button', { name: 'تسجيل الرصيد' }))
    await waitFor(() => expect(add).toHaveBeenLastCalledWith({
      kind: 'parties', party_type: 'supplier', party_id: 7, mode: 'invoice', reference: 'INV-77', invoice_date: '2026-11-01', amount: '300',
    }))
  })

  it('cancels an uncollected opening invoice after confirming, not a collected one', async () => {
    const invoice = {
      id: 5, number: 'CI-000005', client: { id: 1, name_ar: 'عميل أ', name_en: null }, yard: null, reference: 'OLD-1',
      invoice_date: '2026-10-01', due_date: '2026-11-01', amount: '800.00', status: 'issued' as const,
    }
    vi.spyOn(openingBalancesService, 'overview').mockResolvedValue(overview({
      opening_date: '2026-12-14',
      client_invoices: [
        { ...invoice, collected_amount: '0.00' },
        { ...invoice, id: 6, number: 'CI-000006', collected_amount: '100.00' },
      ],
    }))
    const cancel = vi.spyOn(openingBalancesService, 'cancel').mockResolvedValue()
    const user = userEvent.setup()
    renderPage(['opening-balances.index', 'opening-balances.manage'])

    const row = (await screen.findByText('CI-000005')).closest('tr') as HTMLElement
    const collectedRow = screen.getByText('CI-000006').closest('tr') as HTMLElement
    expect(within(collectedRow).queryByRole('button', { name: 'إلغاء' })).not.toBeInTheDocument()
    await user.click(within(row).getByRole('button', { name: 'إلغاء' }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'تأكيد الإلغاء' }))
    await waitFor(() => expect(cancel).toHaveBeenCalledWith('client-invoices', 5))
  })

  it('enters a driver balance owed by him and an employee advance with its installments', async () => {
    vi.spyOn(openingBalancesService, 'overview').mockResolvedValue(overview({ opening_date: '2026-12-14' }))
    const add = vi.spyOn(openingBalancesService, 'add').mockResolvedValue({ id: 1, number: 'OB-000001' })
    const user = userEvent.setup()
    renderPage(['opening-balances.index', 'opening-balances.manage'])

    const driverForm = await screen.findByTestId('opening-driver-form')
    await pickOption(user, within(driverForm).getByLabelText('السائق'), '21')
    await pickOption(user, within(driverForm).getByLabelText('الاتجاه'), 'debit')
    await user.type(within(driverForm).getByLabelText('المبلغ'), '150')
    await user.click(within(driverForm).getByRole('button', { name: 'تسجيل رصيد السائق' }))
    await waitFor(() => expect(add).toHaveBeenCalledWith({ kind: 'drivers', driver_id: 21, side: 'debit', amount: '150' }))

    const advanceForm = screen.getByTestId('opening-advance-form')
    await pickOption(user, within(advanceForm).getByLabelText('الموظف'), '31')
    await user.type(within(advanceForm).getByLabelText('المتبقي من السلفة'), '900')
    await user.clear(within(advanceForm).getByLabelText('عدد الأقساط'))
    await user.type(within(advanceForm).getByLabelText('عدد الأقساط'), '3')
    await user.clear(within(advanceForm).getByLabelText('أول شهر خصم'))
    await user.type(within(advanceForm).getByLabelText('أول شهر خصم'), '2027-01')
    await user.click(within(advanceForm).getByRole('button', { name: 'تسجيل السلفة' }))
    await waitFor(() => expect(add).toHaveBeenLastCalledWith({ kind: 'advances', employee_id: 31, amount: '900', installments_count: 3, start_month: '2027-01' }))
  })

  it('lists drivers and advances in their sections and cancels an active one', async () => {
    const base = { side: 'credit' as const, amount: '800.00', description: null, status: 'active' as const, driver: null, employee: null, advance: null }
    vi.spyOn(openingBalancesService, 'overview').mockResolvedValue(overview({
      opening_date: '2026-12-14',
      party_balances: [
        { ...base, id: 1, number: 'OB-000001', party_type: 'driver', driver: { id: 21, name_ar: 'سائق أ' } },
        { ...base, id: 2, number: 'OB-000002', party_type: 'employee', side: 'debit', status: 'cancelled', employee: { id: 31, employee_number: 'EMP-1', name_ar: 'موظف ب' }, advance: { id: 9, number: 'ADV-000009', installments_count: 2, start_month: '2026-12' } },
      ],
    }))
    const cancel = vi.spyOn(openingBalancesService, 'cancel').mockResolvedValue()
    const user = userEvent.setup()
    renderPage(['opening-balances.index', 'opening-balances.manage'])

    const driverRow = (await screen.findByText('OB-000001')).closest('tr') as HTMLElement
    expect(within(driverRow).getByText('مستحق للسائق')).toBeInTheDocument()
    const advanceRow = screen.getByText('OB-000002').closest('tr') as HTMLElement
    expect(within(advanceRow).getByText('ADV-000009')).toBeInTheDocument()
    expect(within(advanceRow).queryByRole('button', { name: 'إلغاء' })).not.toBeInTheDocument()
    await user.click(within(driverRow).getByRole('button', { name: 'إلغاء' }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'تأكيد الإلغاء' }))
    await waitFor(() => expect(cancel).toHaveBeenCalledWith('party-balances', 1))
  })

  it('is read-only without the manage permission', async () => {
    vi.spyOn(openingBalancesService, 'overview').mockResolvedValue(overview({ opening_date: '2026-12-14' }))
    renderPage(['opening-balances.index'])

    await waitFor(() => expect(screen.getByTestId('opening-date')).toHaveTextContent('14/12/2026'))
    expect(screen.queryByTestId('opening-client-form')).not.toBeInTheDocument()
    expect(screen.queryByTestId('opening-driver-form')).not.toBeInTheDocument()
    expect(openingBalancesService.partyOptions).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: 'حفظ أرصدة الحسابات' })).not.toBeInTheDocument()
  })

  it('asks whose balance it is once there are yards, and carriers stay with transport', async () => {
    vi.spyOn(openingBalancesService, 'partyOptions').mockResolvedValue({ drivers: [], employees: [], yards: [{ id: 3, code: null, name_ar: 'ساحة جدة' }] })
    vi.spyOn(openingBalancesService, 'overview').mockResolvedValue(overview({ opening_date: '2026-12-14' }))
    const add = vi.spyOn(openingBalancesService, 'add').mockResolvedValue({ id: 1, number: 'OB-000001' })
    const user = userEvent.setup()
    renderPage(['opening-balances.index', 'opening-balances.manage'])

    const form = await screen.findByTestId('opening-party-form')
    await pickOption(user, within(form).getByLabelText('المورد'), '7')
    await user.click(within(form).getByRole('radio', { name: /رصيد واحد/ }))
    await user.type(within(form).getByLabelText('الرصيد'), '500')
    const submit = within(form).getByRole('button', { name: 'تسجيل الرصيد' })
    expect(submit).toBeDisabled()
    await pickOption(user, within(form).getByLabelText('النقل أو الساحة'), '3')
    await user.click(submit)
    await waitFor(() => expect(add).toHaveBeenCalledWith({ kind: 'parties', party_type: 'supplier', party_id: 7, yard_id: 3, mode: 'balance', amount: '500' }))

    await pickOption(user, within(form).getByLabelText('النوع'), 'carrier')
    expect(within(form).queryByLabelText('النقل أو الساحة')).not.toBeInTheDocument()
  })

  it('shows whose each balance is and filters by it', async () => {
    const deposit = { client: { id: 1, name_ar: 'عميل أ', name_en: null }, amount: '10.00', description: null, status: 'active' as const }
    vi.spyOn(openingBalancesService, 'overview').mockResolvedValue(overview({
      deposits: [
        { ...deposit, id: 1, number: 'OB-1', yard: null },
        { ...deposit, id: 2, number: 'OB-2', yard: { id: 3, name_ar: 'ساحة جدة', name_en: null } },
      ],
    }))
    const user = userEvent.setup()
    renderPage(['opening-balances.index'])

    expect(within((await screen.findByText('OB-2')).closest('tr') as HTMLElement).getByText('ساحة جدة')).toBeInTheDocument()
    expect(within(screen.getByText('OB-1').closest('tr') as HTMLElement).getByText('النقل')).toBeInTheDocument()
    await pickOption(user, within(screen.getByTestId('opening-side-filter')).getByRole('button'), '3')
    expect(screen.queryByText('OB-1')).not.toBeInTheDocument()
    expect(screen.getByText('OB-2')).toBeInTheDocument()
  })
})
