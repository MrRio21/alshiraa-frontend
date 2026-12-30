import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { accountsService, yardAccountsService } from '../../api/accountsService'
import { yardAccountingService } from '../../api/yardAccountingService'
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

const yards = [{ id: 1, name_ar: 'ساحة جدة', name_en: null }, { id: 2, name_ar: 'ساحة الدمام', name_en: null }]

function renderPage(permissions: string[], of?: 'yards') {
  seedAuthUser({ permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <ChartOfAccountsPage of={of} />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('ChartOfAccountsPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(accountsService, 'tree').mockResolvedValue(tree)
    vi.spyOn(yardAccountingService, 'options').mockResolvedValue({ yards, cash_accounts: [], expense_accounts: [], suppliers: [], purchase_tax_rate: 15, vat_registered: true })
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

  it('a treasury goes to one side; with entries it keeps it; a shared one is pointed out', async () => {
    const user = userEvent.setup()
    const used = node({ id: 6, parent_id: 3, code: '1001001001002', name_ar: 'خزنة ساحة جدة', kind: 'cash_box', level: 5, has_entries: true, works_with_transport: false, works_with_yards: true })
    const both = node({ id: 7, parent_id: 3, code: '1001001001003', name_ar: 'خزنة قديمة', kind: 'cash_box', level: 5, has_entries: true, works_with_transport: true, works_with_yards: true })
    vi.spyOn(accountsService, 'tree').mockResolvedValue([node({ children: [node({ ...cash, children: [{ ...boxes, children: [treasury, used, both] }] })] })])
    const create = vi.spyOn(accountsService, 'create').mockResolvedValue(node({ id: 9 }))
    const update = vi.spyOn(accountsService, 'update').mockResolvedValue(both)
    renderPage(['accounts.index', 'accounts.store', 'accounts.update'])

    expect(await screen.findByRole('alert')).toHaveTextContent('خزنة قديمة')
    expect(screen.getByRole('alert')).not.toHaveTextContent('خزنة ساحة جدة')
    await user.click(screen.getByRole('button', { name: 'توسيع الكل' }))

    await user.click(screen.getByRole('button', { name: 'إضافة حساب تحت الصندوق' }))
    await user.type(screen.getByLabelText(/اسم الحساب/), 'خزنة جديدة')
    await user.click(screen.getByRole('radio', { name: 'الساحات' }))
    await user.click(screen.getByRole('button', { name: 'حفظ' }))
    await waitFor(() => expect(create).toHaveBeenCalledWith({ parent_id: 3, name_ar: 'خزنة جديدة', name_en: null, works_with_transport: false, works_with_yards: true }))

    await user.click(screen.getByRole('button', { name: 'تعديل خزنة ساحة جدة' }))
    expect(screen.getByRole('radio', { name: 'النقل' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'إلغاء' }))

    await user.click(screen.getByRole('button', { name: 'تعديل خزنة قديمة' }))
    await user.click(screen.getByRole('button', { name: 'حفظ' }))
    expect(await screen.findByText('يُرجى اختيار جهة واحدة: النقل أو الساحات')).toBeInTheDocument()
    expect(update).not.toHaveBeenCalled()
    await user.click(screen.getByRole('radio', { name: 'النقل' }))
    await user.click(screen.getByRole('button', { name: 'حفظ' }))
    await waitFor(() => expect(update).toHaveBeenCalledWith(7, expect.objectContaining({ works_with_transport: true, works_with_yards: false })))
  })

  it("the yards' chart opens whole, asks for no side and leaves headings and system accounts alone", async () => {
    const user = userEvent.setup()
    const box = node({ id: 6, parent_id: 3, code: '1001001001002', name_ar: 'خزنة الساحة', kind: 'cash_box', level: 5, can_add_child: false, can_edit: true, works_with_transport: false, works_with_yards: true })
    const headings = { can_add_child: false, can_edit: false }
    vi.spyOn(yardAccountsService, 'tree').mockResolvedValue([node({ ...headings, children: [node({ ...cash, ...headings, children: [{ ...boxes, can_edit: false, children: [box] }] })] })])
    const create = vi.spyOn(yardAccountsService, 'create').mockResolvedValue(box)
    renderPage(['yard-accounts.index', 'yard-accounts.store', 'yard-accounts.update'], 'yards')

    expect(await screen.findByText('خزنة الساحة')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'دليل حسابات الساحات' })).toBeInTheDocument()
    expect(accountsService.tree).not.toHaveBeenCalled()
    expect(screen.getAllByRole('button', { name: /^تعديل / })).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'إضافة حساب تحت الصندوق' }))
    expect(screen.queryByRole('radio')).not.toBeInTheDocument()
    await user.type(screen.getByLabelText(/اسم الحساب/), 'خزنة الشرقية')
    await screen.findByRole('checkbox', { name: 'ساحة الدمام' })
    await user.click(screen.getByRole('button', { name: 'حفظ' }))
    expect(await screen.findByText('يُرجى اختيار الساحات التي تستخدم هذا الحساب')).toBeInTheDocument()
    expect(create).not.toHaveBeenCalled()
    await user.click(screen.getByRole('checkbox', { name: 'ساحة الدمام' }))
    await user.click(screen.getByRole('button', { name: 'حفظ' }))
    await waitFor(() => expect(create).toHaveBeenCalledWith({ parent_id: 3, name_ar: 'خزنة الشرقية', name_en: null, yard_ids: [2] }))
  })

  it("a yards' bank: the accountant sees its yards and IBAN, the manager changes them", async () => {
    const user = userEvent.setup()
    const bank = node({
      id: 8, parent_id: 5, code: '1001001002001', name_ar: 'بنك الساحات', kind: 'bank', level: 5, can_add_child: false, can_edit: true, works_with_transport: false, works_with_yards: true,
      yards: [yards[0]], bank: { iban: 'SA0380000000608010167519', account_number: null, swift_code: null, is_public: true, has_logo: false },
    })
    vi.spyOn(yardAccountsService, 'tree').mockResolvedValue([bank])
    const update = vi.spyOn(yardAccountsService, 'update').mockResolvedValue(bank)
    const saveBank = vi.spyOn(yardAccountsService, 'saveBank').mockResolvedValue(bank)
    renderPage(['yard-accounts.index', 'yard-accounts.update'], 'yards')

    expect(await screen.findByText('ساحة جدة')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'تعديل بنك الساحات' }))
    expect(screen.getByText('SA0380000000608010167519')).toBeInTheDocument()
    expect(screen.queryByLabelText(/الآيبان/)).not.toBeInTheDocument()
    expect(screen.queryByRole('checkbox', { name: 'ساحة جدة' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'حفظ' }))
    await waitFor(() => expect(update).toHaveBeenCalledWith(8, { name_ar: 'بنك الساحات', name_en: null, is_active: true }))
    expect(saveBank).not.toHaveBeenCalled()
    cleanup()

    renderPage(['yard-accounts.index', 'yard-accounts.update', 'yard-accounts.bank', 'yards.view-all'], 'yards')
    await user.click(await screen.findByRole('button', { name: 'تعديل بنك الساحات' }))
    expect(await screen.findByRole('checkbox', { name: 'ساحة جدة' })).toBeChecked()
    await user.click(screen.getByRole('checkbox', { name: 'ساحة الدمام' }))
    await user.click(screen.getByRole('button', { name: 'حفظ' }))
    await waitFor(() => expect(update).toHaveBeenLastCalledWith(8, expect.objectContaining({ yard_ids: [1, 2] })))
    await waitFor(() => expect(saveBank).toHaveBeenCalled())
  })
})
