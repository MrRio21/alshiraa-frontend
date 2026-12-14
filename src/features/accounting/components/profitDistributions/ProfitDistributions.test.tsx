import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { profitDistributionsService } from '../../api/profitDistributionsService'
import type { ProfitDistribution } from '../../types/profitDistribution.type'
import { ProfitDistributionsPage } from './ProfitDistributionsPage'

const SUMMARY = {
  retained_earnings: '10000.00',
  partners: [
    { id: 81, code: '3002001', name: 'جاري الشريك أحمد', balance: '0.00' },
    { id: 82, code: '3002002', name: 'جاري الشريك سارة', balance: '-300.00' },
  ],
}

const distribution: ProfitDistribution = {
  id: 1, number: 'PD-000001', distribution_date: '2026-12-14', description: 'أرباح 2025', total: '6000.00',
  lines: [
    { partner_account: { id: 81, code: '3002001', name_ar: 'جاري الشريك أحمد', name_en: null }, percentage: '60.000', amount: '3600.00' },
    { partner_account: { id: 82, code: '3002002', name_ar: 'جاري الشريك سارة', name_en: null }, percentage: '40.000', amount: '2400.00' },
  ],
  status: 'active', cancel_reason: null, cancelled_at: null, created_at: null,
}

const page = (items: ProfitDistribution[]) => ({
  data: items,
  meta: { current_page: 1, last_page: 1, per_page: 20, total: items.length, from: 1, to: items.length },
  links: { first: null, last: null, prev: null, next: null },
})

function renderPage(permissions: string[]) {
  seedAuthUser({ roles: ['admin'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter><ProfitDistributionsPage /></MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('profit distributions', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(profitDistributionsService, 'summary').mockResolvedValue(SUMMARY)
  })

  it('shows retained earnings and partner balances, and splits a total by percentages', async () => {
    vi.spyOn(profitDistributionsService, 'list').mockResolvedValue(page([]) as never)
    const add = vi.spyOn(profitDistributionsService, 'add').mockResolvedValue(distribution)
    const user = userEvent.setup()
    renderPage(['profit-distributions.index', 'profit-distributions.store'])

    const summary = await screen.findByTestId('partners-summary')
    await waitFor(() => expect(summary).toHaveTextContent('10,000'))
    expect(within(summary).getByText(/سارة/).closest('li')?.querySelector('.text-red-600')).toHaveTextContent('300')

    await user.click(screen.getByRole('button', { name: 'توزيع جديد' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('توزيع بالنسب: المبلغ الكلي'), '6000')
    await user.type(within(dialog).getByLabelText('النسبة جاري الشريك أحمد'), '60')
    await user.type(within(dialog).getByLabelText('النسبة جاري الشريك سارة'), '40')
    await user.click(within(dialog).getByRole('button', { name: 'احسب المبالغ من النسب' }))
    expect(within(dialog).getByLabelText('النصيب جاري الشريك أحمد')).toHaveValue('3600.00')
    expect(within(dialog).getByTestId('pd-total-shares')).toHaveTextContent('6,000')

    await user.click(within(dialog).getByRole('button', { name: 'تسجيل التوزيع' }))
    await waitFor(() => expect(add).toHaveBeenCalledWith(expect.objectContaining({
      lines: [
        { partner_account_id: 81, amount: '3600.00', percentage: '60' },
        { partner_account_id: 82, amount: '2400.00', percentage: '40' },
      ],
    })))
  })

  it('refuses a total above retained earnings, and cancels a distribution with a reason', async () => {
    vi.spyOn(profitDistributionsService, 'list').mockResolvedValue(page([distribution]) as never)
    const cancel = vi.spyOn(profitDistributionsService, 'cancel').mockResolvedValue({ ...distribution, status: 'cancelled' })
    const user = userEvent.setup()
    renderPage(['profit-distributions.index', 'profit-distributions.store', 'profit-distributions.cancel'])

    await user.click(await screen.findByRole('button', { name: 'توزيع جديد' }))
    let dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('النصيب جاري الشريك أحمد'), '12000')
    await user.click(within(dialog).getByLabelText('اختيار جاري الشريك سارة'))
    expect(within(dialog).getByText('الإجمالي أكبر من الأرباح المرحلة المتاحة.')).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'تسجيل التوزيع' })).toBeDisabled()
    await user.click(within(dialog).getByRole('button', { name: 'رجوع' }))

    await user.click(screen.getByRole('button', { name: 'إلغاء PD-000001' }))
    dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('سبب الإلغاء'), 'خطأ في النسب')
    await user.click(within(dialog).getByRole('button', { name: 'تأكيد الإلغاء' }))
    await waitFor(() => expect(cancel).toHaveBeenCalledWith(1, 'خطأ في النسب'))
  })
})
