import { beforeEach, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { axiosInstance } from '@/lib/axios'
import { seedAuthUser } from '@/test/authFixtures'
import { UnpaidExitsPanel } from './UnpaidExitsPanel'

const exit = {
  id: 3, yard_entry_id: 9, exited_at: '2026-12-20T10:00:00Z', released_at: '2026-12-21T10:00:00Z', state: 'released', total_amount: 700,
  is_invoiced: false, released_by_name: 'المدير', unpaid_release_reason: 'يسدد غدًا',
  yard_entry: { id: 9, entry_number: 'JED-9', yard_id: 5, yard_name: 'ساحة جدة', client_id: 4, client_name: 'شركة النور', container_number: 'MSCU1' },
}
const invoiced = { ...exit, id: 4, yard_entry_id: 10, is_invoiced: true, invoice_unpaid: true, client_invoice_id: 77, yard_entry: { ...exit.yard_entry, id: 10, entry_number: 'JED-10' } }

function renderPanel(items: object[]) {
  const get = vi.spyOn(axiosInstance, 'get').mockResolvedValue({ data: { items, pagination: { total: items.length, current_page: 1, last_page: 1, per_page: 6 } } })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter><UnpaidExitsPanel yardId={5} /></MemoryRouter>
    </QueryClientProvider>,
  )
  return get
}

beforeEach(() => {
  vi.restoreAllMocks()
  seedAuthUser({ roles: ['employee'], permissions: ['yard-exits.index', 'yard-invoices.index', 'yard-invoices.store'] })
})

it('lists who left owing, why, and the next step of each', async () => {
  const get = renderPanel([exit, invoiced])

  expect(await screen.findByRole('heading', { name: 'حاويات خرجت ولم تُسدَّد بعد (2)' })).toBeInTheDocument()
  expect(get.mock.calls[0][1]?.params).toMatchObject({ yard_id: 5, left_unpaid: 1, sort_dir: 'asc' })
  expect(screen.getAllByText('المدير: يسدد غدًا')).toHaveLength(2)
  expect(screen.getByRole('link', { name: 'إصدار الفاتورة' })).toHaveAttribute('href', '/accounting/yard-invoices/new?client_id=4&yard_id=5')
  expect(screen.getByRole('link', { name: 'فاتورة بانتظار التحصيل' })).toHaveAttribute('href', '/accounting/yard-invoices/77')
  expect(screen.getByRole('link', { name: 'عرض الكل' })).toHaveAttribute('href', '/yard-exits?state=left_unpaid')
})

it('says so when nothing is owed', async () => {
  renderPanel([])
  expect(await screen.findByText('لا توجد مبالغ مستحقة على حاويات خرجت')).toBeInTheDocument()
})
