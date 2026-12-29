import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { Sidebar } from '@/components/layout/Sidebar'
import { filterNavItemsByPermission, getModuleIdFromPath, getModuleNav } from '@/config/moduleNavigation'
import { useYardChoice } from '@/features/yards/hooks/useCurrentYard'
import { axiosInstance } from '@/lib/axios'
import { seedAuthUser } from '@/test/authFixtures'
import { PaymentVouchersListPage } from '../vouchers/PaymentVouchersListPage'
import { FinancialReportsPage } from '../reports/FinancialReportsPage'

const YARDS = [{ id: 3, name_ar: 'ساحة جدة', name_en: null }, { id: 4, name_ar: 'ساحة الرياض', name_en: null }]
const income = {
  report: 'income-statement', from: '2026-12-01', to: '2026-12-31', side: 'yards', yard_id: 4, yard_ids: [4],
  revenue: [], expenses: [], total_revenue: '50.00', total_expenses: '5.00', net_profit: '45.00', sides: null,
}
let requests: { url: string; params: Record<string, unknown> }[]
const asked = (url: string) => requests.filter((request) => request.url === url).map((request) => request.params)

function renderAt(path: string, yards = YARDS) {
  requests = []
  vi.spyOn(axiosInstance, 'get').mockImplementation(async (url, config) => {
    requests.push({ url, params: config?.params ?? {} })
    if (url === '/accounting/yard-accounting/options') return { data: { yards, cash_accounts: [], expense_accounts: [], suppliers: [] } }
    if (url === '/accounting/yard-reports') return { data: [{ key: 'income-statement', label: 'قائمة الدخل', party: null, period: 'range', party_optional: true, sides: true }] }
    if (url === '/accounting/yard-reports/options') return { data: { yards, accounts: [], suppliers: [] } }
    if (url === '/accounting/yard-reports/income-statement') return { data: income }
    return { data: [] }
  })
  seedAuthUser({ roles: ['yard-accountant'], permissions: ['yard-vouchers.index', 'yard-reports.income-statement'] })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>
        <Sidebar />
        <Routes>
          <Route path="/accounting/yard-vouchers" element={<PaymentVouchersListPage side="yards" />} />
          <Route path="/accounting/yard-reports" element={<FinancialReportsPage of="yards" />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('the yards’ own accounts', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    useYardChoice.setState({ yardId: 4 })
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }))
  })

  it('live in the yards section, each page by its own permission, and leave the accounting section to transport', () => {
    for (const page of ['invoices/5', 'receipts', 'vouchers/new', 'purchases', 'transfers', 'reports']) {
      expect(getModuleIdFromPath(`/ar/accounting/yard-${page}`)).toBe('yards')
    }
    expect(getModuleIdFromPath('/accounting/client-invoices')).toBe('accounting')
    expect(getModuleIdFromPath('/accounting/financial-reports')).toBe('accounting')

    const allowed = (permission: string) => permission === 'yard-reports.client-aging'
    const items = filterNavItemsByPermission(getModuleNav('yards')!.items, allowed, (permissions) => permissions.some(allowed))
    expect(items.map((item) => item.children?.map((child) => child.path))).toEqual([['/accounting/yard-reports']])
  })

  it('a list opens on the current yard, and can show all of them', async () => {
    const user = userEvent.setup()
    renderAt('/accounting/yard-vouchers')
    await waitFor(() => expect(asked('/accounting/yard-vouchers').map((params) => params.yard_id)).toEqual([4]))

    await user.click(screen.getByRole('button', { name: /^الساحة/ }))
    await user.click(await screen.findByRole('option', { name: /كل الساحات/ }))
    await waitFor(() => expect(asked('/accounting/yard-vouchers').map((params) => params.yard_id)).toEqual([4, undefined]))
  })

  it('a single yard is neither chosen nor filtered', async () => {
    renderAt('/accounting/yard-vouchers', [YARDS[0]])
    await waitFor(() => expect(asked('/accounting/yard-vouchers').map((params) => params.yard_id)).toEqual([undefined]))
    expect(screen.queryByRole('button', { name: /^الساحة/ })).not.toBeInTheDocument()
  })

  it('the reports run on the current yard from the yards’ own address, without transport', async () => {
    const user = userEvent.setup()
    renderAt('/accounting/yard-reports')
    const yard = await screen.findByLabelText('الساحة')
    expect(yard).toHaveValue('4')
    expect(within(yard).queryByRole('option', { name: 'النقل' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'عرض' }))
    await waitFor(() => expect(asked('/accounting/yard-reports/income-statement')[0]).toMatchObject({ yard_id: '4' }))
    expect(screen.queryByTestId('net-profit-transport')).not.toBeInTheDocument()

    await user.selectOptions(yard, 'ساحة جدة')
    expect(useYardChoice.getState().yardId).toBe(3)
    expect(requests.some((request) => request.url.startsWith('/accounting/financial-reports'))).toBe(false)
  })
})
