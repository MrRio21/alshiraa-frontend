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
    await within(form).findByRole('option', { name: 'مورد الإطارات' })
    await user.selectOptions(within(form).getByLabelText('المورد'), '7')
    await user.click(within(form).getByRole('radio', { name: /رصيد واحد/ }))
    expect(within(form).queryByLabelText('رقم فاتورة المورد')).not.toBeInTheDocument()
    await user.type(within(form).getByLabelText('الرصيد'), '500')
    await user.click(within(form).getByRole('button', { name: 'تسجيل الرصيد' }))
    await waitFor(() => expect(add).toHaveBeenCalledWith({ kind: 'parties', party_type: 'supplier', party_id: 7, mode: 'balance', amount: '500' }))

    await user.click(within(form).getByRole('radio', { name: /فواتير مفتوحة/ }))
    expect(within(form).getByLabelText('تاريخ الفاتورة')).toHaveAttribute('max', '2026-12-14')
    await user.type(within(form).getByLabelText('رقم فاتورة المورد'), 'INV-77')
    await user.type(within(form).getByLabelText('تاريخ الفاتورة'), '2026-11-01')
    await user.type(within(form).getByLabelText('المتبقي على الفاتورة'), '300')
    await user.click(within(form).getByRole('button', { name: 'تسجيل الرصيد' }))
    await waitFor(() => expect(add).toHaveBeenLastCalledWith({
      kind: 'parties', party_type: 'supplier', party_id: 7, mode: 'invoice', reference: 'INV-77', invoice_date: '2026-11-01', amount: '300',
    }))
  })

  it('cancels an uncollected opening invoice after confirming, not a collected one', async () => {
    const invoice = {
      id: 5, number: 'CI-000005', client: { id: 1, name_ar: 'عميل أ', name_en: null }, reference: 'OLD-1',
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

  it('is read-only without the manage permission', async () => {
    vi.spyOn(openingBalancesService, 'overview').mockResolvedValue(overview({ opening_date: '2026-12-14' }))
    renderPage(['opening-balances.index'])

    await waitFor(() => expect(screen.getByTestId('opening-date')).toHaveTextContent('2026-12-14'))
    expect(screen.queryByTestId('opening-client-form')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'حفظ أرصدة الحسابات' })).not.toBeInTheDocument()
  })
})
