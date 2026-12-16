import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { yearCloseService } from '../../api/yearCloseService'
import type { YearClosePreview, YearClosing } from '../../types/yearClose.type'
import { YearClosePage } from './YearClosePage'

const preview = (overrides: Partial<YearClosePreview> = {}): YearClosePreview => ({
  year: 2026, finished: true,
  revenue: [{ account_id: 1, code: '4001', name_ar: 'إيرادات النقل', name_en: 'Transport revenue', balance: '10000.00' }],
  expenses: [{ account_id: 2, code: '5001001', name_ar: 'مصروفات الخدمات', name_en: 'Service expenses', balance: '4000.00' }],
  total_revenue: '10000.00', total_expenses: '4000.00', net_profit: '6000.00',
  checks: [
    { key: 'depreciation', done: true, message: '' },
    { key: 'vat', done: true, message: '' },
    { key: 'zakat', done: true, message: '' },
  ],
  can_close: true,
  ...overrides,
})

const closing: YearClosing = {
  id: 3, number: 'YC-000001', year: 2026, revenue: '10000.00', expenses: '4000.00', net_profit: '6000.00',
  status: 'closed', created_by: 'محاسب', created_at: null, reopen_reason: null,
}

function renderPage(permissions: string[]) {
  seedAuthUser({ roles: ['accounts'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter><YearClosePage /></MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('yearly close', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('shows the income statement and closes the next finished year after confirming', async () => {
    vi.spyOn(yearCloseService, 'years').mockResolvedValue({
      years: [
        { year: 2027, finished: false, closing: null, is_next: false, can_reopen: false },
        { year: 2026, finished: true, closing: null, is_next: true, can_reopen: false },
      ],
    })
    vi.spyOn(yearCloseService, 'preview').mockResolvedValue(preview())
    const close = vi.spyOn(yearCloseService, 'close').mockResolvedValue(closing)
    const user = userEvent.setup()
    renderPage(['year-close.index', 'year-close.close'])

    const panel = await screen.findByTestId('year-2026')
    expect(within(panel).getByText('إيرادات النقل')).toBeInTheDocument()
    expect(within(panel).getAllByText(/6,000/).length).toBeGreaterThan(0)
    await user.click(within(panel).getByRole('button', { name: /إقفال السنة/ }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'تأكيد الإقفال' }))
    await waitFor(() => expect(close).toHaveBeenCalledWith(2026))
  })

  it('a missing condition blocks the close and says why', async () => {
    vi.spyOn(yearCloseService, 'years').mockResolvedValue({ years: [{ year: 2026, finished: true, closing: null, is_next: true, can_reopen: false }] })
    vi.spyOn(yearCloseService, 'preview').mockResolvedValue(preview({
      can_close: false,
      checks: [
        { key: 'depreciation', done: false, message: 'الشهر الجاي في الإهلاك هو 2026-11.' },
        { key: 'vat', done: true, message: '' },
        { key: 'zakat', done: false, message: 'لازم تسجل الزكاة وضريبة الدخل لسنة 2026 الأول.' },
      ],
    }))
    renderPage(['year-close.index', 'year-close.close'])

    expect(await screen.findByText('الشهر الجاي في الإهلاك هو 2026-11.')).toBeInTheDocument()
    expect(screen.getByText(/لازم تسجل الزكاة/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /إقفال السنة/ })).toBeDisabled()
  })

  it('reopening the latest closed year needs its own permission', async () => {
    vi.spyOn(yearCloseService, 'years').mockResolvedValue({ years: [{ year: 2026, finished: true, closing, is_next: false, can_reopen: true }] })
    vi.spyOn(yearCloseService, 'preview').mockResolvedValue(preview())
    renderPage(['year-close.index', 'year-close.close'])

    expect(await screen.findByText(/YC-000001/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /إعادة فتح السنة/ })).not.toBeInTheDocument()
  })
})
