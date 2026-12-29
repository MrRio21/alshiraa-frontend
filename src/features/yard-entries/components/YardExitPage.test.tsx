import { beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { useYardChoice } from '@/features/yards/hooks/useCurrentYard'
import { axiosInstance } from '@/lib/axios'
import { seedAuthUser } from '@/test/authFixtures'
import { YardExitPage } from './YardExitPage'
import { YardOutboundPage } from './YardOutboundPage'

const cashClient = { id: 1, name_ar: 'شركة النور', credit_days: 0, credit_limit: '0.00' }
const creditClient = { ...cashClient, credit_days: 30 }
const entry = {
  id: 9, entry_number: '26122001', yard_id: 5, yard: { id: 5, name: 'ساحة جدة' }, container_number: 'MSCU1', status: 'active',
  entered_at: '2026-12-15T10:00:00Z', free_days: 0, client_id: 1 as number | null, client: cashClient as typeof cashClient | null, exit: null as object | null,
}
const costs = { storage_days: 5, storage_amount: 300, services_amount: 50, extra_fees: 0, total_amount: 350 }
let asked: Record<string, unknown>[]

function InvoicePage() {
  return <p>invoice {useLocation().search}</p>
}

function open(path: string, data: typeof entry, permissions?: string[]) {
  asked = []
  vi.spyOn(axiosInstance, 'get').mockImplementation(async (url, config) => {
    if (url === '/yards/options') return { data: [{ id: 5, code: 'JED', name: 'ساحة جدة' }] }
    if (url === '/yard-entries/9') return { data }
    if (url !== '/yard-entries') return { data: [] }
    asked.push(config?.params)
    return { data: { items: [data], pagination: { total: 1, current_page: 1, last_page: 1, per_page: 12 } } }
  })
  const post = vi.spyOn(axiosInstance, 'post').mockImplementation(async (url) => ({ data: url.endsWith('/preview') ? costs : { ...costs, id: 3 } }))
  const put = vi.spyOn(axiosInstance, 'put').mockResolvedValue({ data: { id: 3 } })
  seedAuthUser(permissions ? { roles: ['employee'], permissions } : { roles: ['super-admin'], permissions: [] })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/yards/outbound" element={<YardOutboundPage />} />
          <Route path="/yards/outbound/:entryId" element={<YardExitPage />} />
          <Route path="/accounting/yard-invoices/new" element={<InvoicePage />} />
          <Route path="/yard-exits" element={<p>exits</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
  return { put, saved: () => post.mock.calls.filter(([url]) => url === '/yard-entries/9/exit').map(([, body]) => body) }
}

beforeEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  useYardChoice.setState({ yardId: null })
})

it('opens the page of a container from its row, and goes on to its invoice after the exit', async () => {
  const user = userEvent.setup()
  const { saved } = open('/yards/outbound', entry)

  await user.type(await screen.findByRole('textbox', { name: 'بحث' }), 'SCU1')
  await waitFor(() => expect(asked[asked.length - 1]).toMatchObject({ search: 'SCU1', status: 'active', yard_id: 5 }))
  await user.click(await screen.findByText('شركة النور'))

  expect(await screen.findByText(/عميل نقدي: الحاوية تبقى في مكانها/)).toBeInTheDocument()
  expect(await screen.findByText(/350/)).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'تسجيل الخروج' }))

  await waitFor(() => expect(saved()).toHaveLength(1))
  expect(Object.keys(saved()[0] as object).filter((key) => key.startsWith('payment'))).toEqual([])
  expect(await screen.findByText('invoice ?client_id=1&yard_id=5')).toBeInTheDocument()
})

it('goes back to the list when the user does not issue yard invoices', async () => {
  const user = userEvent.setup()
  const { saved } = open('/yards/outbound/9', { ...entry, client: creditClient }, ['yard-exits.store'])

  expect(await screen.findByText(/عميل آجل/)).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'تسجيل الخروج' }))
  await waitFor(() => expect(saved()).toHaveLength(1))
  expect(await screen.findByRole('heading', { name: 'تسجيل الخروج من الساحة' })).toBeInTheDocument()
})

it('lets a person who is not a client leave, and says a client is needed for the invoice', async () => {
  const user = userEvent.setup()
  const { saved } = open('/yards/outbound/9', { ...entry, client_id: null, client: null, external_customer_name: 'أحمد سالم' } as typeof entry)

  expect(await screen.findByText(/لا يوجد عميل: اختره أولًا/)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'اختيار العميل' })).toHaveAttribute('href', expect.stringMatching(/\/yard-entries\/9\/edit$/))
  await user.click(screen.getByRole('button', { name: 'تسجيل الخروج' }))

  await waitFor(() => expect(saved()).toHaveLength(1))
  expect(await screen.findByRole('heading', { name: 'تسجيل الخروج من الساحة' })).toBeInTheDocument()
})

it('corrects a saved exit, unless it is invoiced', async () => {
  const user = userEvent.setup()
  const exit = { ...costs, id: 3, yard_entry_id: 9, exited_at: '2026-12-20T10:00:00Z', storage_amount: '300.00', released_to_name: 'أحمد', is_invoiced: false }
  const { put } = open('/yards/outbound/9', { ...entry, status: 'exited', client: creditClient, exit })

  await user.type(await screen.findByDisplayValue('أحمد'), ' علي')
  await user.click(screen.getByRole('button', { name: 'حفظ التعديلات' }))
  await waitFor(() => expect(put).toHaveBeenCalled())
  expect(put.mock.calls[0][1]).toMatchObject({ released_to_name: 'أحمد علي', storage_amount: 300 })
  expect(await screen.findByText('exits')).toBeInTheDocument()

  cleanup()
  open('/yards/outbound/9', { ...entry, status: 'exited', exit: { ...exit, is_invoiced: true } })
  expect(await screen.findByText(/صدرت فاتورته/)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'حفظ التعديلات' })).not.toBeInTheDocument()
})

it('dates an exit on another day only with a reason', async () => {
  const user = userEvent.setup()
  const { saved } = open('/yards/outbound/9', { ...entry, client: creditClient }, ['yard-exits.store', 'yard-entries.correct'])

  fireEvent.change(await screen.findByLabelText('وقت الخروج'), { target: { value: '2026-12-16T12:00' } })
  await user.type(await screen.findByLabelText(/سبب التصحيح/), 'خرجت يومها')
  await user.click(screen.getByRole('button', { name: 'تسجيل الخروج' }))
  await waitFor(() => expect(saved()).toHaveLength(1))
  expect(saved()[0]).toMatchObject({ correction_reason: 'خرجت يومها' })

  cleanup()
  open('/yards/outbound/9', { ...entry, client: creditClient }, ['yard-exits.store'])
  fireEvent.change(await screen.findByLabelText('وقت الخروج'), { target: { value: '2026-12-16T12:00' } })
  expect(await screen.findByText(/يحتاج موافقة المدير/)).toBeInTheDocument()
})

it('shows what a recorded exit waits for: payment, then confirming that it left', async () => {
  const user = userEvent.setup()
  const exit = { ...costs, id: 3, yard_entry_id: 9, exited_at: '2026-12-20T10:00:00Z', is_invoiced: false, state: 'awaiting_payment' }
  open('/yards/outbound/9', { ...entry, exit }, ['yard-exits.release', 'yard-exits.update'])
  expect(await screen.findByText('في انتظار السداد')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'تأكيد الخروج' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'إخراج بدون سداد' })).not.toBeInTheDocument()

  cleanup()
  open('/yards/outbound/9', { ...entry, exit: { ...exit, is_invoiced: true } }, ['yard-exits.release'])
  expect(await screen.findByText(/أُلغي سند قبض الفاتورة/)).toBeInTheDocument()

  cleanup()
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  open('/yards/outbound/9', { ...entry, exit: { ...exit, is_invoiced: true, state: 'ready', overstay_days: 2 } }, ['yard-exits.release'])
  expect(await screen.findByText(/ما زالت في الساحة منذ 2 يوم/)).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'تأكيد الخروج' }))
  await waitFor(() => expect(axiosInstance.post).toHaveBeenCalledWith('/yard-entries/9/exit/release', {}))
})

it('lets who may do it release an unpaid container, only with a reason', async () => {
  const user = userEvent.setup()
  const exit = { ...costs, id: 3, yard_entry_id: 9, exited_at: '2026-12-20T10:00:00Z', is_invoiced: false, state: 'awaiting_payment' }
  open('/yards/outbound/9', { ...entry, exit }, ['yard-exits.release', 'yard-exits.release-unpaid'])

  await user.click(await screen.findByRole('button', { name: 'إخراج بدون سداد' }))
  expect(screen.getByRole('button', { name: 'إخراج الحاوية' })).toBeDisabled()
  await user.type(screen.getByLabelText('السبب'), 'يسدد غدًا')
  await user.click(screen.getByRole('button', { name: 'إخراج الحاوية' }))
  await waitFor(() => expect(axiosInstance.post).toHaveBeenCalledWith('/yard-entries/9/exit/release-unpaid', { reason: 'يسدد غدًا' }))
})
