import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { accountsService } from '../../api/accountsService'
import type { Account } from '../../types/account.type'
import { ChartOfAccountsPage } from './ChartOfAccountsPage'

function node(overrides: Partial<Account>): Account {
  return {
    id: 1,
    parent_id: null,
    code: '1',
    name_ar: 'الأصول',
    name_en: null,
    type: 'asset',
    kind: 'general',
    level: 1,
    is_system: false,
    is_active: true,
    has_entries: false,
    is_postable: false,
    can_add_child: true,
    can_delete: false,
    children: [],
    ...overrides,
  }
}

const treasury = node({ id: 4, parent_id: 3, code: '1001001001001', name_ar: 'الخزينة الرئيسية', kind: 'cash_box', level: 5, is_system: true, is_postable: true, can_add_child: false })
const boxes = node({ id: 3, parent_id: 2, code: '1001001001', name_ar: 'الصندوق', kind: 'cash_box', level: 4, children: [treasury] })
const cash = node({ id: 2, parent_id: 1, code: '1001001', name_ar: 'النقدية', level: 3, children: [boxes] })
const tree: Account[] = [node({ children: [cash] })]

function renderPage(permissions: string[]) {
  seedAuthUser({ permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <ChartOfAccountsPage />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('ChartOfAccountsPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(accountsService, 'tree').mockResolvedValue(tree)
  })

  it('shows the roots and opens a branch on demand; search opens matching paths', async () => {
    const user = userEvent.setup()
    renderPage(['accounts.index'])

    expect(await screen.findByText('الأصول')).toBeInTheDocument()
    expect(screen.queryByText('النقدية')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'توسيع' }))
    expect(screen.getByText('النقدية')).toBeInTheDocument()

    await user.type(screen.getByPlaceholderText('ابحث برقم الحساب أو اسمه...'), 'الخزينة')
    expect(screen.getByText('الخزينة الرئيسية')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /إضافة حساب تحت/ })).not.toBeInTheDocument()
  })

  it('adds a sub-account under the chosen parent', async () => {
    const user = userEvent.setup()
    const create = vi.spyOn(accountsService, 'create').mockResolvedValue(node({ id: 9, code: '1001001001002' }))
    renderPage(['accounts.index', 'accounts.store'])

    await user.click(await screen.findByRole('button', { name: 'توسيع الكل' }))
    await user.click(screen.getByRole('button', { name: 'إضافة حساب تحت الصندوق' }))
    expect(screen.queryByRole('button', { name: 'إضافة حساب تحت الخزينة الرئيسية' })).not.toBeInTheDocument()

    await user.type(screen.getByLabelText(/اسم الحساب/), 'خزينة الفرع')
    await user.click(screen.getByRole('button', { name: 'حفظ' }))

    await waitFor(() => expect(create).toHaveBeenCalledWith({ parent_id: 3, name_ar: 'خزينة الفرع', name_en: null, works_with_transport: true, works_with_yards: false }))
  })

  it('a new bank takes its IBAN (spaces ignored), SWIFT and logo after it is saved', async () => {
    const banks = node({ id: 5, parent_id: 2, code: '1001001002', name_ar: 'البنوك', kind: 'bank', level: 4 })
    vi.spyOn(accountsService, 'tree').mockResolvedValue([node({ children: [node({ ...cash, children: [boxes, banks] })] })])
    const created = node({ id: 12, code: '1001001002001', kind: 'bank' })
    const create = vi.spyOn(accountsService, 'create').mockResolvedValue(created)
    const saveBank = vi.spyOn(accountsService, 'saveBank').mockResolvedValue(created)
    const uploadLogo = vi.spyOn(accountsService, 'uploadBankLogo').mockResolvedValue(created)
    const user = userEvent.setup()
    renderPage(['accounts.index', 'accounts.store', 'accounts.update'])

    await user.click(await screen.findByRole('button', { name: 'توسيع الكل' }))
    await user.click(screen.getByRole('button', { name: 'إضافة حساب تحت البنوك' }))
    await user.type(screen.getByLabelText(/اسم الحساب/), 'مصرف الراجحي')

    await user.type(screen.getByLabelText(/الآيبان/), 'SA12')
    await user.click(screen.getByRole('button', { name: 'حفظ' }))
    expect(await screen.findByText('الآيبان السعودي: SA و 22 رقماً')).toBeInTheDocument()
    expect(create).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText(/الآيبان/))
    await user.type(screen.getByLabelText(/الآيبان/), 'sa03 8000 0000 6080 1016 7519')
    await user.type(screen.getByLabelText(/السويفت/), 'rjhisari')
    const logo = new File(['png'], 'rajhi.png', { type: 'image/png' })
    await user.upload(screen.getByLabelText('شعار البنك'), logo)
    await user.click(screen.getByRole('button', { name: 'حفظ' }))

    await waitFor(() => expect(uploadLogo).toHaveBeenCalledWith(12, logo))
    expect(create).toHaveBeenCalledWith({ parent_id: 5, name_ar: 'مصرف الراجحي', name_en: null, works_with_transport: true, works_with_yards: false })
    expect(saveBank).toHaveBeenCalledWith(12, { iban: 'SA0380000000608010167519', account_number: null, swift_code: 'RJHISARI', is_public: true })
  })
})
