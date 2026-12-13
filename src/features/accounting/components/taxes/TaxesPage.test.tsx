import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { vatSettlementsService } from '../../api/vatSettlementsService'
import { zakatTaxService } from '../../api/zakatTaxService'
import { TaxesPage } from './TaxesPage'

function renderPage(permissions: string[], url = '/accounting/taxes') {
  seedAuthUser({ roles: ['accounts'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[url]}><TaxesPage /></MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('VAT and zakat page', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(vatSettlementsService, 'periods').mockResolvedValue({ mode: 'quarterly', periods: [] } as never)
    vi.spyOn(zakatTaxService, 'years').mockResolvedValue({ years: [{ year: 2027, finished: false, assessment: null }] })
  })

  it('shows both tabs, the VAT return first, and switches to zakat', async () => {
    const user = userEvent.setup()
    renderPage(['vat-settlements.index', 'zakat-tax.index'])

    expect(await screen.findByRole('heading', { name: 'الإقرار الضريبي' })).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'الزكاة وضريبة الدخل' }))
    expect(await screen.findByRole('heading', { name: 'الزكاة وضريبة الدخل' })).toBeInTheDocument()
  })

  it('opens the tab named in the link', async () => {
    renderPage(['vat-settlements.index', 'zakat-tax.index'], '/accounting/taxes?tab=zakat')
    expect(await screen.findByTestId('zakat-year-2027')).toBeInTheDocument()
  })

  it('with one permission only its tab shows, without the tab bar', async () => {
    renderPage(['zakat-tax.index'])
    expect(await screen.findByTestId('zakat-year-2027')).toBeInTheDocument()
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
    expect(vatSettlementsService.periods).not.toHaveBeenCalled()
  })
})
