import { afterEach, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { axiosInstance } from '@/lib/axios'
import { YardInvoiceFormPage } from '@/features/accounting/components/yard-invoices/YardInvoiceFormPage'
import { yardWalkInService } from '../api/yardWalkInService'
import { WalkInHint } from './form/WalkInHint'
import { YardWalkInsPage } from './YardWalkInsPage'

afterEach(() => vi.restoreAllMocks())

function show(ui: React.ReactElement, path = '/') {
  seedAuthUser({ roles: ['super-admin'], permissions: [] })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  )
}

it('lists each person once, with links to their cargo and invoices', async () => {
  vi.spyOn(axiosInstance, 'get').mockResolvedValue({ data: [] })
  vi.spyOn(yardWalkInService, 'list').mockResolvedValue({
    data: [{ id_number: '2345678901', name: 'أحمد سالم', phone: '0501234567', entries: 3, inside: 1, last_entered_at: '2026-12-20T10:00:00Z' }],
    meta: { total: 1, per_page: 15, current_page: 1, last_page: 1, from: 1, to: 1 },
  } as unknown as Awaited<ReturnType<typeof yardWalkInService.list>>)
  show(<YardWalkInsPage />)

  expect(await screen.findByText('أحمد سالم')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'الشحنات أحمد سالم' })).toHaveAttribute('href', '/yard-entries?tab=all&search=2345678901')
  expect(screen.getByRole('link', { name: 'الفواتير أحمد سالم' })).toHaveAttribute('href', '/accounting/yard-invoices?search=2345678901')
})

it('offers the registered client an ID number belongs to', async () => {
  vi.spyOn(yardWalkInService, 'lookup').mockResolvedValue({ client: { id: 7, name_ar: 'شركة النور', name_en: null }, person: null })
  const onPickClient = vi.fn()
  show(<WalkInHint idNumber="2345678901" onPickClient={onPickClient} onFill={vi.fn()} />)

  await userEvent.click(await screen.findByRole('button', { name: 'اختياره بدلًا من ذلك' }))
  expect(onPickClient).toHaveBeenCalledWith(7)
})

it('fills in the details of someone who came before', async () => {
  const person = { name: 'أحمد سالم', phone: '0501234567', entries: 2 }
  vi.spyOn(yardWalkInService, 'lookup').mockResolvedValue({ client: null, person })
  const onFill = vi.fn()
  show(<WalkInHint idNumber="2345678901" onPickClient={vi.fn()} onFill={onFill} />)

  await userEvent.click(await screen.findByRole('button', { name: 'تعبئة بياناته' }))
  expect(onFill).toHaveBeenCalledWith(person)
})

it('opens the invoice on one person, by their name', async () => {
  const get = vi.spyOn(axiosInstance, 'get').mockImplementation(async (url) => ({
    data: String(url).endsWith('/billable')
      ? {
          client: { id: 9, code: 'WALK-IN', name_ar: 'عميل نقدي غير مسجل', name_en: null }, yard: { id: 5, name_ar: 'ساحة جدة', name_en: null },
          customer: { name: 'أحمد سالم', phone: '0501234567', id_number: '2345678901' }, credit_days: 0, deposit_balance: '0.00', tax_rate: '15.00', exits: [],
        }
      : { yards: [{ id: 5, name_ar: 'ساحة جدة', name_en: null }], cash_accounts: [] },
  }))
  show(<YardInvoiceFormPage />, '/accounting/yard-invoices/new?client_id=9&yard_id=5&customer=2345678901')

  expect(await screen.findByText(/أحمد سالم/)).toBeInTheDocument()
  expect(get).toHaveBeenCalledWith('/accounting/yard-invoices/billable', { params: { client_id: 9, yard_id: 5, customer_id_number: '2345678901' } })
})
