import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { vatSettlementsService } from '../../api/vatSettlementsService'
import type { VatPeriodsResult } from '../../types/vatSettlement.type'
import { VatReturnPanel } from './VatReturnPanel'

const periods: VatPeriodsResult = {
  mode: 'monthly',
  periods: [
    { start: '2026-12-01', end: '2026-12-31', status: 'open', output_vat: '0.00', input_vat: '0.00', net_vat: '0.00', finished: false, can_settle: false },
    { start: '2026-11-01', end: '2026-11-30', status: 'open', output_vat: '150.00', input_vat: '60.00', net_vat: '90.00', finished: true, can_settle: true },
    { id: 4, number: 'VS-000001', start: '2026-10-01', end: '2026-10-31', status: 'settled', output_vat: '30.00', input_vat: '0.00', net_vat: '30.00', finished: true, can_settle: false, can_cancel: true },
  ],
}

function renderPage(permissions: string[]) {
  seedAuthUser({ roles: ['accounts'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <VatReturnPanel />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('VAT return', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(vatSettlementsService, 'periods').mockResolvedValue(periods)
  })

  it('settles the next finished period and shows its return document by document', async () => {
    vi.spyOn(vatSettlementsService, 'period').mockResolvedValue({
      start: '2026-11-01',
      end: '2026-11-30',
      settlement: null,
      sales: { lines: [{ date: '2026-11-15', kind: 'client_invoice', type: null, number: 'CI-000001', taxable_amount: '1000.00', vat: '150.00' }, { date: '2026-11-16', kind: 'general_receipt', type: null, reversed: true, number: 'GR-000009', taxable_amount: '-100.00', vat: '-15.00' }], taxable_amount: '900.00', vat: '135.00' },
      purchases: { lines: [], taxable_amount: '0.00', vat: '0.00' },
      net_vat: '150.00',
    })
    const settle = vi.spyOn(vatSettlementsService, 'settle').mockResolvedValue(periods.periods[1])
    const user = userEvent.setup()
    renderPage(['vat-settlements.index', 'vat-settlements.settle'])

    expect(await screen.findByText('VS-000001', { exact: false })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /تسوية الفترة/ })).toHaveLength(1)
    expect(screen.queryByRole('button', { name: /إلغاء التسوية/ })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'عرض 2026-11-01' }))
    const report = await screen.findByTestId('vat-return')
    expect(within(report).getByText(/CI-000001/)).toBeInTheDocument()
    expect(within(report).getByText(/GR-000009/).closest('td')).toHaveTextContent(/^إلغاء /)

    await user.click(screen.getByRole('button', { name: /تسوية الفترة/ }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'تأكيد التسوية' }))
    await waitFor(() => expect(settle).toHaveBeenCalled())
    expect(settle.mock.calls[0][0]).toBe('2026-11-01')
  })

  it('reopening the latest settlement needs its own permission and a reason', async () => {
    const cancel = vi.spyOn(vatSettlementsService, 'cancel').mockResolvedValue(periods.periods[2])
    const user = userEvent.setup()
    renderPage(['vat-settlements.index', 'vat-settlements.cancel'])

    await user.click(await screen.findByRole('button', { name: /إلغاء التسوية/ }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'تأكيد الإلغاء' }))
    expect(cancel).not.toHaveBeenCalled()
    await user.type(within(dialog).getByLabelText(/السبب/), 'فاتورة ناقصة')
    await user.click(within(dialog).getByRole('button', { name: 'تأكيد الإلغاء' }))
    await waitFor(() => expect(cancel).toHaveBeenCalledWith(4, 'فاتورة ناقصة'))
  })
})
