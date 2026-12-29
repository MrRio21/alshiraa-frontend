import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { pickOption } from '@/test/pickOption'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { cashTransfersService, sideTransfersService } from '../../api/cashTransfersService'
import type { CashTransfer, TransferAccountOption } from '../../types/cashTransfer.type'
import { yardAccountingService } from '../../api/yardAccountingService'
import { CashTransfersPage } from './CashTransfersPage'

const ACCOUNTS: TransferAccountOption[] = [
  { id: 5, code: '1001001001001', name: 'الخزينة الرئيسية', kind: 'cash_box', balance: '1000.00' },
  { id: 9, code: '1001001002001', name: 'بنك الراجحي', kind: 'bank', balance: '-50.00' },
]

const transfer: CashTransfer = {
  id: 1, number: 'TR-000001', transfer_date: '2026-12-14',
  from_account: { id: 5, code: '1001001001001', name_ar: 'الخزينة الرئيسية', name_en: null },
  to_account: { id: 9, code: '1001001002001', name_ar: 'بنك الراجحي', name_en: null },
  amount: '600.00', fee: '5.00', reference: 'DEP-77', description: null, has_attachment: false, attachment_name: null,
  status: 'active', cancel_reason: null, cancelled_at: null, created_at: null,
}

const page = (items: CashTransfer[]) => ({
  data: items,
  meta: { current_page: 1, last_page: 1, per_page: 20, total: items.length, from: 1, to: items.length },
  links: { first: null, last: null, prev: null, next: null },
})

function renderPage(permissions: string[]) {
  seedAuthUser({ roles: ['accounts'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter><CashTransfersPage /></MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('cash transfers', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(cashTransfersService, 'accounts').mockResolvedValue(ACCOUNTS)
  })

  it('records a transfer with a fee, showing balances and refusing more than a treasury holds', async () => {
    vi.spyOn(cashTransfersService, 'list').mockResolvedValue(page([]) as never)
    const add = vi.spyOn(cashTransfersService, 'add').mockResolvedValue(transfer)
    const user = userEvent.setup()
    renderPage(['cash-transfers.index', 'cash-transfers.store'])

    await user.click(await screen.findByRole('button', { name: 'تحويل جديد' }))
    const dialog = await screen.findByRole('dialog')
    await pickOption(user, within(dialog).getByLabelText('من حساب'), '5')
    expect(within(dialog).getByTestId('tr-from-balance')).toHaveTextContent('1,000')
    // the source account is not offered as the destination
    await user.click(within(dialog).getByLabelText('إلى حساب'))
    expect(within(screen.getByRole('listbox')).queryByRole('option', { name: /الخزينة الرئيسية/ })).not.toBeInTheDocument()
    await pickOption(user, within(dialog).getByLabelText('إلى حساب'), '9')

    await user.type(within(dialog).getByLabelText('المبلغ'), '1000')
    await user.type(within(dialog).getByLabelText('عمولة بنكية (اختياري)'), '5')
    expect(within(dialog).getByText('رصيد الحساب المحوَّل منه غير كافٍ.')).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'تسجيل التحويل' })).toBeDisabled()

    await user.clear(within(dialog).getByLabelText('المبلغ'))
    await user.type(within(dialog).getByLabelText('المبلغ'), '600')
    await user.type(within(dialog).getByLabelText('رقم مرجعي (اختياري)'), 'DEP-77')
    await user.click(within(dialog).getByRole('button', { name: 'تسجيل التحويل' }))
    await waitFor(() => expect(add).toHaveBeenCalledWith(expect.objectContaining({
      from_account_id: 5, to_account_id: 9, amount: '600', fee: '5', reference: 'DEP-77',
    })))
  })

  it('cancels with a reason only', async () => {
    vi.spyOn(cashTransfersService, 'list').mockResolvedValue(page([transfer]) as never)
    const cancel = vi.spyOn(cashTransfersService, 'cancel').mockResolvedValue({ ...transfer, status: 'cancelled' })
    const user = userEvent.setup()
    renderPage(['cash-transfers.index', 'cash-transfers.cancel'])

    await user.click(await screen.findByRole('button', { name: 'إلغاء TR-000001' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('button', { name: 'تأكيد الإلغاء' })).toBeDisabled()
    await user.type(within(dialog).getByLabelText('سبب الإلغاء'), 'مبلغ غلط')
    await user.click(within(dialog).getByRole('button', { name: 'تأكيد الإلغاء' }))
    await waitFor(() => expect(cancel).toHaveBeenCalledWith(1, 'مبلغ غلط'))
  })

  it('shows no add or cancel without their permissions', async () => {
    vi.spyOn(cashTransfersService, 'list').mockResolvedValue(page([transfer]) as never)
    renderPage(['cash-transfers.index'])

    expect(await screen.findByText('TR-000001')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'تحويل جديد' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'إلغاء TR-000001' })).not.toBeInTheDocument()
  })

  it('moves money between transport and a yard for who may, always to the other side', async () => {
    const between = { ...transfer, id: 2, number: 'TR-000002', between_sides: true, yard: { id: 3, name_ar: 'ساحة جدة', name_en: null } }
    vi.spyOn(cashTransfersService, 'list').mockResolvedValue(page([between]) as never)
    vi.spyOn(yardAccountingService, 'options').mockResolvedValue({ yards: [{ id: 3, name_ar: 'ساحة جدة', name_en: null }], cash_accounts: [], expense_accounts: [], suppliers: [] } as never)
    vi.spyOn(sideTransfersService, 'accounts').mockResolvedValue([
      { ...ACCOUNTS[0], side: 'transport' }, { ...ACCOUNTS[1], side: 'transport' },
      { id: 20, code: '20', name: 'خزنة الساحة', kind: 'cash_box', balance: '900.00', side: 'yards' },
    ])
    const add = vi.spyOn(sideTransfersService, 'add').mockResolvedValue(between)
    const plain = vi.spyOn(cashTransfersService, 'add')
    const cancel = vi.spyOn(sideTransfersService, 'cancel').mockResolvedValue(between)
    const user = userEvent.setup()
    renderPage(['cash-transfers.index', 'side-transfers.store', 'side-transfers.cancel'])

    await user.click(await screen.findByRole('button', { name: 'تحويل بين النقل والساحات' }))
    const dialog = await screen.findByRole('dialog')
    await pickOption(user, within(dialog).getByLabelText('من حساب'), '20')
    await user.click(within(dialog).getByLabelText('إلى حساب'))
    expect(within(screen.getByRole('listbox')).queryByRole('option', { name: /خزنة الساحة/ })).not.toBeInTheDocument()
    await pickOption(user, within(dialog).getByLabelText('إلى حساب'), '9')
    await user.type(within(dialog).getByLabelText('المبلغ'), '300')
    await user.click(within(dialog).getByRole('button', { name: 'تسجيل التحويل' }))
    await waitFor(() => expect(add).toHaveBeenCalled())
    expect(add.mock.calls[0][0]).toMatchObject({ yard_id: 3, from_account_id: 20, to_account_id: 9, amount: '300' })
    expect(plain).not.toHaveBeenCalled()

    await user.click(await screen.findByRole('button', { name: 'إلغاء TR-000002' }))
    await user.type(await screen.findByLabelText('سبب الإلغاء'), 'خطأ')
    await user.click(screen.getByRole('button', { name: 'تأكيد الإلغاء' }))
    await waitFor(() => expect(cancel).toHaveBeenCalledWith(2, 'خطأ'))
  })

  it('who only works on one side sees the transfer but cannot record or cancel one', async () => {
    vi.spyOn(cashTransfersService, 'list').mockResolvedValue(page([{ ...transfer, between_sides: true }]) as never)
    renderPage(['cash-transfers.index', 'cash-transfers.store', 'cash-transfers.cancel'])
    expect(await screen.findByText('بين النقل والساحات')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'تحويل بين النقل والساحات' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^إلغاء/ })).not.toBeInTheDocument()
  })
})
