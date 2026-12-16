import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { zakatTaxService } from '../../api/zakatTaxService'
import type { ZakatTaxAssessment } from '../../types/zakatTax.type'
import { ZakatTaxPanel } from './ZakatTaxPanel'

const posted: ZakatTaxAssessment = {
  id: 4, number: 'ZT-000001', year: 2025, zakat_amount: '46400.00', tax_amount: '80000.00', total: '126400.00',
  notes: 'حسب إقرار المحاسب القانوني', status: 'posted', created_by: 'محاسب', created_at: null, cancel_reason: null,
}

function renderPage(permissions: string[]) {
  seedAuthUser({ roles: ['accounts'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter><ZakatTaxPanel /></MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('zakat and income tax', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(zakatTaxService, 'years').mockResolvedValue({
      years: [
        { year: 2027, finished: false, assessment: null },
        { year: 2026, finished: true, assessment: null },
        { year: 2025, finished: true, assessment: posted },
      ],
    })
  })

  it('posts a finished year\'s amounts with notes after confirming', async () => {
    const post = vi.spyOn(zakatTaxService, 'post').mockResolvedValue({ ...posted, id: 5, year: 2026 })
    const user = userEvent.setup()
    renderPage(['zakat-tax.index', 'zakat-tax.post'])

    const card = await screen.findByTestId('zakat-year-2026')
    const save = within(card).getByRole('button', { name: /تسجيل/ })
    expect(save).toBeDisabled()
    await user.type(within(card).getByLabelText('مبلغ ضريبة الدخل'), '5000')
    await user.type(within(card).getByLabelText('الملاحظات (تفاصيل الحساب)'), 'حصة أجنبية 40%')
    await user.click(save)
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'تأكيد التسجيل' }))

    await waitFor(() => expect(post).toHaveBeenCalledWith({ year: 2026, zakat_amount: 0, tax_amount: 5000, notes: 'حصة أجنبية 40%' }))
    expect(within(screen.getByTestId('zakat-year-2027')).getByText(/لم تنتهِ السنة بعد/)).toBeInTheDocument()
  })

  it('shows a posted year with its notes; cancelling needs its own permission', async () => {
    renderPage(['zakat-tax.index'])
    const card = await screen.findByTestId('zakat-year-2025')
    expect(within(card).getByText('ZT-000001')).toBeInTheDocument()
    expect(within(card).getByText(/126,400/)).toBeInTheDocument()
    expect(within(card).getByText('حسب إقرار المحاسب القانوني')).toBeInTheDocument()
    expect(within(card).queryByRole('button', { name: /إلغاء التسجيل/ })).not.toBeInTheDocument()
    expect(within(screen.getByTestId('zakat-year-2026')).queryByLabelText('مبلغ الزكاة')).not.toBeInTheDocument()
  })
})
