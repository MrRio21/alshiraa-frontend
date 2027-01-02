import { beforeEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { useYardChoice } from '@/features/yards/hooks/useCurrentYard'
import * as download from '@/lib/authorizedDownload'
import { axiosInstance } from '@/lib/axios'
import { seedAuthUser } from '@/test/authFixtures'
import { YardExitsListPage } from './YardExitsListPage'

const exit = {
  id: 3, yard_entry_id: 9, exited_at: '2026-12-20T10:00:00Z', total_amount: 350, released_to_name: 'أحمد علي', released_to_phone: '0550000000', notes: 'سليمة', payment_type: 'credit', payment_due_date: '2027-01-10',
  yard_entry: {
    id: 9, entry_number: 'A1-2-26122001', yard_id: 5, yard_name: 'ساحة جدة', client_id: 4 as number | null, client_name: 'شركة النور', container_number: 'MSCU1',
    container_type: { id: 2, name: 'مبرد' }, container_load: 'empty', entered_at: '2026-12-15T10:00:00Z',
  },
}
let asked: Record<string, unknown>[]

function renderPage(permissions: string[], data: object = exit, path = '/yard-exits') {
  asked = []
  vi.spyOn(axiosInstance, 'get').mockImplementation(async (url, config) => {
    if (url === '/yards/options') return { data: [{ id: 5, code: 'JED', name: 'ساحة جدة' }] }
    if (url !== '/yard-exits') return { data: [] }
    asked.push(config?.params)
    return { data: { items: [data], pagination: { total: 1, current_page: 1, last_page: 1, per_page: 12 } } }
  })
  seedAuthUser({ roles: ['employee'], permissions })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/yard-exits" element={<YardExitsListPage />} />
          <Route path="/yards/outbound" element={<p>new exit</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

beforeEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  useYardChoice.setState({ yardId: null })
})

it('lists what left the yard, filters it and leads to a new check-out', async () => {
  const user = userEvent.setup()
  renderPage(['yard-exits.index', 'yard-exits.store', 'yard-exits.update', 'yard-exits.destroy'])

  expect(await screen.findByText('MSCU1')).toBeInTheDocument()
  for (const text of ['A1-2-26122001', 'شركة النور', 'مبرد · فارغة', 'أحمد علي']) expect(screen.getByText(text)).toBeInTheDocument()
  expect(asked[0]).toMatchObject({ yard_id: 5, page: 1 })

  await user.type(screen.getByLabelText('من تاريخ'), '2026-12-01')
  await waitFor(() => expect(asked[asked.length - 1]).toMatchObject({ date_from: '2026-12-01' }))

  expect(await screen.findByText(/آجل · يستحق 10\/01\/2027/)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /تعديل بيانات الخروج/ })).toHaveAttribute('href', expect.stringMatching(/\/yards\/outbound\/9$/))
  await user.click(screen.getByRole('link', { name: 'تسجيل خروج جديد' }))
  expect(await screen.findByText('new exit')).toBeInTheDocument()
})

it('undoes an exit after asking, and only offers what the user may do', async () => {
  const user = userEvent.setup()
  const remove = vi.spyOn(axiosInstance, 'delete').mockResolvedValue({ data: null })
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  renderPage(['yard-exits.index', 'yard-exits.destroy'])

  await user.click(await screen.findByRole('button', { name: /إلغاء تسجيل الخروج/ }))
  await waitFor(() => expect(remove).toHaveBeenCalledWith('/yard-entries/9/exit'))
  expect(screen.queryByRole('link', { name: 'تسجيل خروج جديد' })).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: /تعديل بيانات الخروج/ })).not.toBeInTheDocument()
})

it('leads each exit to its invoice, or to choosing its client first', async () => {
  const can = ['yard-exits.index', 'yard-exits.update', 'yard-exits.destroy', 'yard-entries.update', 'yard-invoices.store']
  renderPage(can)
  expect(await screen.findByRole('link', { name: 'إصدار الفاتورة' })).toHaveAttribute('href', expect.stringContaining('/accounting/yard-invoices/new?client_id=4&yard_id=5'))

  cleanup()
  renderPage(can, { ...exit, yard_entry: { ...exit.yard_entry, client_id: null } })
  expect(await screen.findByRole('link', { name: 'اختيار العميل للفوترة' })).toHaveAttribute('href', expect.stringMatching(/\/yard-entries\/9\/edit$/))

  cleanup()
  renderPage(can, { ...exit, is_invoiced: true })
  expect(await screen.findByText('صدرت الفاتورة')).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: /تعديل بيانات الخروج/ })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /إلغاء تسجيل الخروج/ })).not.toBeInTheDocument()
})

it('tells which exits still wait, filters by it and confirms the ones ready', async () => {
  const user = userEvent.setup()
  const post = vi.spyOn(axiosInstance, 'post').mockResolvedValue({ data: null })
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  renderPage(['yard-exits.index', 'yard-exits.release'], { ...exit, is_invoiced: true, state: 'ready' })

  await user.click(await screen.findByRole('button', { name: /تأكيد الخروج/ }))
  await waitFor(() => expect(post).toHaveBeenCalledWith('/yard-entries/9/exit/release', {}))

  await user.selectOptions(screen.getByLabelText('حالة الخروج'), 'awaiting_payment')
  await waitFor(() => expect(asked[asked.length - 1]).toMatchObject({ state: 'awaiting_payment', page: 1 }))
})

it('prints the gate-out card of what left, after asking who drove it out', async () => {
  const user = userEvent.setup()
  const put = vi.spyOn(axiosInstance, 'put').mockResolvedValue({ data: null })
  const print = vi.spyOn(download, 'downloadAuthorizedFile').mockResolvedValue(new Blob())
  vi.spyOn(download, 'openBlobInNewTab').mockReturnValue()
  const can = ['yard-exits.index', 'yard-exits.show', 'yard-exits.release']
  const left = { ...exit, state: 'released', released_at: '2026-12-20T10:00:00Z' }

  renderPage(can, { ...exit, state: 'ready' })
  await screen.findByText('MSCU1')
  expect(screen.queryByRole('button', { name: /طباعة بطاقة الخروج/ })).not.toBeInTheDocument()

  cleanup()
  renderPage(can, left)
  await user.click(await screen.findByRole('button', { name: /طباعة بطاقة الخروج/ }))
  await user.type(screen.getByLabelText('اسم السائق'), 'AMAN ALI ')
  await user.type(screen.getByLabelText('رقم الشاحنة'), 'AEA 9165')
  await user.click(screen.getByRole('button', { name: 'حفظ وطباعة' }))
  await waitFor(() => expect(print).toHaveBeenCalledWith('/yard-entries/9/exit/gate-card/pdf'))
  expect(put).toHaveBeenCalledWith('/yard-entries/9/exit/driver', { driver_name: 'AMAN ALI', driver_phone: null, driver_id_number: null, vehicle_plate: 'AEA 9165' })
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

  // Who may only look prints what is saved.
  cleanup()
  renderPage(['yard-exits.index', 'yard-exits.show'], left)
  await user.click(await screen.findByRole('button', { name: /طباعة بطاقة الخروج/ }))
  await waitFor(() => expect(print).toHaveBeenCalledTimes(2))
  expect(put).toHaveBeenCalledTimes(1)
})

it('opens on what left unpaid when the dashboard asks for it', async () => {
  const user = userEvent.setup()
  renderPage(['yard-exits.index'], exit, '/yard-exits?state=left_unpaid')
  await waitFor(() => expect(asked[0]).toMatchObject({ left_unpaid: 1 }))
  expect(asked[0].state).toBeUndefined()

  await user.selectOptions(screen.getByLabelText('حالة الخروج'), 'released')
  await waitFor(() => expect(asked[asked.length - 1]).toMatchObject({ state: 'released' }))
  expect(asked[asked.length - 1].left_unpaid).toBeUndefined()
})
