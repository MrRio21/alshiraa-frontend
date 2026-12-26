import { beforeEach, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { useYardChoice } from '@/features/yards/hooks/useCurrentYard'
import { axiosInstance } from '@/lib/axios'
import { seedAuthUser } from '@/test/authFixtures'
import { YardExitPage } from './YardExitPage'
import { YardOutboundPage } from './YardOutboundPage'

const cashClient = { id: 1, name_ar: 'شركة النور', credit_days: 0, credit_limit: '0.00' }
const creditClient = { ...cashClient, credit_days: 30 }
const entry = {
  id: 9, entry_number: '26122001', yard_id: 5, yard: { id: 5, name: 'ساحة جدة' }, container_number: 'MSCU1', status: 'active',
  entered_at: '2026-12-15T10:00:00Z', free_days: 0, client: cashClient as typeof cashClient | null, exit: null as object | null,
}
const costs = { storage_days: 5, storage_amount: 300, services_amount: 50, extra_fees: 0, total_amount: 350 }
let asked: Record<string, unknown>[]

function open(path: string, data: typeof entry) {
  asked = []
  vi.spyOn(axiosInstance, 'get').mockImplementation(async (url, config) => {
    if (url === '/yards/options') return { data: [{ id: 5, code: 'JED', name: 'ساحة جدة' }] }
    if (url === '/yard-entries/9') return { data }
    if (url !== '/yard-entries') return { data: [] }
    asked.push(config?.params)
    return { data: { items: [data], pagination: { total: 1, current_page: 1, last_page: 1, per_page: 12 } } }
  })
  const post = vi.spyOn(axiosInstance, 'post').mockImplementation(async (url) => ({ data: url.endsWith('/preview') ? costs : { id: 3 } }))
  const put = vi.spyOn(axiosInstance, 'put').mockResolvedValue({ data: { id: 3 } })
  seedAuthUser({ roles: ['super-admin'], permissions: [] })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/yards/outbound" element={<YardOutboundPage />} />
          <Route path="/yards/outbound/:entryId" element={<YardExitPage />} />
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

it('opens the page of a container from its row, and saves a paid exit', async () => {
  const user = userEvent.setup()
  const { saved } = open('/yards/outbound', entry)

  await user.type(await screen.findByRole('textbox', { name: 'بحث' }), 'SCU1')
  await waitFor(() => expect(asked[asked.length - 1]).toMatchObject({ search: 'SCU1', status: 'active', yard_id: 5 }))
  await user.click(await screen.findByText('شركة النور'))

  expect(await screen.findByRole('radio', { name: 'نقدي' })).toBeChecked()
  expect(await screen.findByText(/350/)).toBeInTheDocument()
  await user.click(screen.getByRole('radio', { name: 'تحويل بنكي' }))
  await user.type(screen.getByLabelText('مرجع الدفع'), 'TR-9')
  await user.click(screen.getByRole('button', { name: 'تأكيد الخروج' }))

  await waitFor(() => expect(saved()).toHaveLength(1))
  expect(saved()[0]).toMatchObject({ payment_type: 'cash', payment_method: 'bank_transfer', payment_reference: 'TR-9', payment_due_date: null })
  expect(await screen.findByRole('heading', { name: 'تسجيل الخروج من الساحة' })).toBeInTheDocument()
})

it('offers no credit to a person who is not a client', async () => {
  const user = userEvent.setup()
  const { saved } = open('/yards/outbound/9', { ...entry, client: null, external_customer_name: 'أحمد سالم' } as typeof entry)

  expect(await screen.findByRole('radio', { name: 'نقدي' })).toBeChecked()
  expect(screen.queryByRole('radio', { name: 'آجل' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'تأكيد الخروج' }))

  await waitFor(() => expect(saved()).toHaveLength(1))
  expect(saved()[0]).toMatchObject({ payment_type: 'cash', payment_method: 'cash' })
})

it('starts on credit for a credit client, due after their credit days', async () => {
  const user = userEvent.setup()
  const { saved } = open('/yards/outbound/9', { ...entry, client: creditClient })

  expect(await screen.findByRole('radio', { name: 'آجل' })).toBeChecked()
  await user.click(screen.getByRole('button', { name: 'تأكيد الخروج' }))
  await waitFor(() => expect(saved()).toHaveLength(1))
  const due = new Date(Date.now() + 30 * 86_400_000).toLocaleDateString('en-CA', { timeZone: 'Asia/Riyadh' })
  expect(saved()[0]).toMatchObject({ payment_type: 'credit', payment_method: null, payment_due_date: due })
})

it('asks how it is paid without a client, and for a due date when none is known', async () => {
  const user = userEvent.setup()
  const { saved } = open('/yards/outbound/9', { ...entry, client: null })

  await user.click(await screen.findByRole('button', { name: 'تأكيد الخروج' }))
  expect(await screen.findByText('اختر طريقة الدفع: نقدي أو آجل')).toBeInTheDocument()
  await user.click(screen.getByRole('radio', { name: 'آجل' }))
  await user.click(screen.getByRole('button', { name: 'تأكيد الخروج' }))
  expect(await screen.findByText('حدد تاريخ الاستحقاق')).toBeInTheDocument()
  expect(saved()).toHaveLength(0)
})

it('corrects the payment of a saved exit', async () => {
  const user = userEvent.setup()
  const exit = { ...costs, id: 3, yard_entry_id: 9, exited_at: '2026-12-20T10:00:00Z', storage_amount: '300.00', payment_type: 'cash', payment_method: 'cash', released_to_name: 'أحمد' }
  const { put } = open('/yards/outbound/9', { ...entry, status: 'exited', client: creditClient, exit })

  expect(await screen.findByDisplayValue('أحمد')).toBeInTheDocument()
  await user.click(screen.getByRole('radio', { name: 'آجل' }))
  await user.click(screen.getByRole('button', { name: 'حفظ التعديلات' }))
  await waitFor(() => expect(put).toHaveBeenCalled())
  expect(put.mock.calls[0][1]).toMatchObject({ payment_type: 'credit', payment_due_date: '2027-01-19', storage_amount: 300 })
  expect(await screen.findByText('exits')).toBeInTheDocument()
})
