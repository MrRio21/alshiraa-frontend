import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom'
import { useYardChoice } from '@/features/yards/hooks/useCurrentYard'
import { axiosInstance } from '@/lib/axios'
import { seedAuthUser } from '@/test/authFixtures'
import { PrintableReceipt } from '@/components/shared/PrintableReceipt'
import { usePrintReceiptStore } from '@/store/printReceiptStore'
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
let credit: object | null = null
/** The exit as saved by the page. */
let recorded: object | null = null
const charge = { key: 'storage', description: 'تخزين', quantity: '1.000', price: '350.00', total: '350.00' }
const billable = {
  client: { id: 1, code: 'C1', name_ar: 'شركة النور', name_en: null }, yard: { id: 5, name_ar: 'ساحة جدة', name_en: null }, credit_days: 0, deposit_balance: '0.00', tax_rate: '15.00',
  exits: [3, 4].map((id) => ({ id, entry_number: `E${id}`, container: `MSCU${id}`, entered_at: '2026-12-15', exited_at: '2026-12-20', storage_days: 5, total: '350.00', charges: [charge] })),
}

function InvoicePage() {
  return <p>invoice {useParams().invoiceId}</p>
}

function open(path: string, data: typeof entry, permissions?: string[]) {
  asked = []
  recorded = null
  vi.spyOn(axiosInstance, 'get').mockImplementation(async (url, config) => {
    if (url === '/yards/options') return { data: [{ id: 5, code: 'JED', name: 'ساحة جدة' }] }
    if (url === '/yard-entries/9') return { data: recorded ? { ...data, exit: { ...costs, id: 3, yard_entry_id: 9, exited_at: '2026-12-29T10:00:00Z', state: 'awaiting_payment', ...recorded } } : data }
    if (url.endsWith('/yard-invoices/options')) return { data: { yards: [], cash_accounts: [{ id: 7, code: '1', name: 'خزنة الساحة', name_ar: 'خزنة الساحة', kind: 'cash_box' }] } }
    if (url.endsWith('/yard-invoices/billable')) return { data: billable }
    if (url !== '/yard-entries') return { data: [] }
    asked.push(config?.params)
    return { data: { items: [data], pagination: { total: 1, current_page: 1, last_page: 1, per_page: 12 } } }
  })
  const post = vi.spyOn(axiosInstance, 'post').mockImplementation(async (url) => {
    if (url === '/yard-entries/9/exit') recorded = {}
    if (url.endsWith('/yard-invoices')) {
      recorded = { is_invoiced: true, client_invoice_id: 41, state: 'ready' }
      return { data: { id: 41 } }
    }
    return { data: url.endsWith('/preview') ? { ...costs, credit } : { ...costs, id: 3 } }
  })
  const put = vi.spyOn(axiosInstance, 'put').mockResolvedValue({ data: { id: 3 } })
  seedAuthUser(permissions ? { roles: ['employee'], permissions } : { roles: ['super-admin'], permissions: [] })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/yards/outbound" element={<YardOutboundPage />} />
          <Route path="/yards/outbound/:entryId" element={<YardExitPage />} />
          <Route path="/accounting/yard-invoices/:invoiceId" element={<InvoicePage />} />
          <Route path="/yard-exits" element={<p>exits</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
  return { put, invoices: () => post.mock.calls.filter(([url]) => url.endsWith('/yard-invoices')).map(([, body]) => body), saved: () => post.mock.calls.filter(([url]) => url === '/yard-entries/9/exit').map(([, body]) => body) }
}

beforeEach(() => {
  vi.restoreAllMocks()
  credit = null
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
  // the invoice opens on the same page
  expect(await screen.findByRole('heading', { name: /فاتورة خروج/ })).toBeInTheDocument()
  expect(await screen.findByLabelText(/المبلغ المستلم/)).toBeInTheDocument()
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
  expect(await screen.findByText(/الفاتورة لم تُحصَّل بعد/)).toBeInTheDocument()

  cleanup()
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  open('/yards/outbound/9', { ...entry, exit: { ...exit, is_invoiced: true, state: 'ready', overstay_days: 2 } }, ['yard-exits.release'])
  expect(await screen.findByText(/ما زالت في الساحة منذ 2 يوم/)).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'تأكيد الخروج' }))
  await waitFor(() => expect(axiosInstance.post).toHaveBeenCalledWith('/yard-entries/9/exit/release', {}))
})

it('lets who may do it release an unpaid container, only with a reason', async () => {
  const user = userEvent.setup()
  const exit = { ...costs, id: 3, yard_entry_id: 9, exited_at: '2026-12-20T10:00:00Z', is_invoiced: true, state: 'awaiting_payment' }
  open('/yards/outbound/9', { ...entry, exit }, ['yard-exits.release', 'yard-exits.release-unpaid'])

  await user.click(await screen.findByRole('button', { name: 'إخراج بدون سداد' }))
  expect(screen.getByRole('button', { name: 'إخراج الحاوية' })).toBeDisabled()
  await user.type(screen.getByLabelText('السبب'), 'يسدد غدًا')
  await user.click(screen.getByRole('button', { name: 'إخراج الحاوية' }))
  await waitFor(() => expect(axiosInstance.post).toHaveBeenCalledWith('/yard-entries/9/exit/release-unpaid', { reason: 'يسدد غدًا' }))
})

it('stops a client over their credit limit, unless who may gives a reason', async () => {
  const user = userEvent.setup()
  credit = { limit: 1000, owed: 1402.5, exceeded: true }
  open('/yards/outbound/9', { ...entry, client: creditClient }, ['yard-exits.store'])
  expect(await screen.findByText('تجاوز العميل حد الائتمان')).toBeInTheDocument()
  expect(screen.getByText(/الرجوع إلى المدير/)).toBeInTheDocument()
  expect(screen.queryByLabelText(/سبب الموافقة/)).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'تسجيل الخروج' })).toBeDisabled()

  cleanup()
  const { saved } = open('/yards/outbound/9', { ...entry, client: creditClient }, ['yard-exits.store', 'yard-exits.over-credit'])
  await user.type(await screen.findByLabelText(/سبب الموافقة/), 'يسدد غدًا')
  await user.click(screen.getByRole('button', { name: 'تسجيل الخروج' }))
  await waitFor(() => expect(saved()).toHaveLength(1))
  expect(saved()[0]).toMatchObject({ over_credit_reason: 'يسدد غدًا' })
})

it('no container leaves without an invoice, not even by the manager', async () => {
  const exit = { ...costs, id: 3, yard_entry_id: 9, exited_at: '2026-12-20T10:00:00Z', is_invoiced: false, state: 'awaiting_invoice' }
  open('/yards/outbound/9', { ...entry, client: creditClient, exit }, ['yard-exits.release', 'yard-exits.release-unpaid'])
  expect(await screen.findByText('في انتظار الفاتورة')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /الخروج$|إخراج/ })).not.toBeInTheDocument()

  cleanup()
  open('/yards/outbound/9', { ...entry, exit: { ...exit, state: 'awaiting_payment' } }, ['yard-exits.release', 'yard-exits.release-unpaid'])
  expect(await screen.findByText('في انتظار السداد')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'إخراج بدون سداد' })).not.toBeInTheDocument()
})

describe('the invoice on the exit page', () => {
  const both = ['yard-exits.store', 'yard-exits.update', 'yard-exits.release', 'yard-invoices.store', 'yard-invoices.index']
  const record = async (permissions: string[]) => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup()
    const opened = open('/yards/outbound/9', entry, permissions)
    await user.click(await screen.findByRole('button', { name: 'تسجيل الخروج' }))
    await user.type(await screen.findByLabelText(/المبلغ المستلم/), '402.5')
    return { user, ...opened }
  }

  it('issues this exit only and confirms it left, in one step', async () => {
    const { user, invoices } = await record(both)
    expect(screen.queryByText('MSCU4')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'إصدار وتأكيد الخروج' }))
    await waitFor(() => expect(invoices()).toHaveLength(1))
    expect(invoices()[0]).toMatchObject({ exit_ids: [3], confirm_exit: true, payment: { source: 'cash', cash_account_id: 7, received_amount: '402.5' } })
    expect(await screen.findByText('invoice 41')).toBeInTheDocument()
  })

  it('issues alone and stays, with the exit ready to be confirmed', async () => {
    const { user, invoices } = await record(both)
    await user.click(screen.getByRole('button', { name: 'إصدار الفاتورة' }))
    await waitFor(() => expect(invoices()).toHaveLength(1))
    expect(invoices()[0]).not.toHaveProperty('confirm_exit')
    expect(await screen.findByRole('button', { name: 'تأكيد الخروج' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'عرض الفاتورة' })).toHaveAttribute('href', expect.stringMatching(/yard-invoices\/41$/))
  })

  it('does not offer the confirmation to who may not confirm exits', async () => {
    await record(both.filter((permission) => permission !== 'yard-exits.release'))
    expect(screen.getByRole('button', { name: 'إصدار الفاتورة' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'إصدار وتأكيد الخروج' })).not.toBeInTheDocument()
  })
})

it('prints the contract under the company letterhead from the settings', async () => {
  const user = userEvent.setup()
  vi.spyOn(window, 'print').mockImplementation(() => undefined)
  open('/yards/outbound', entry)
  const get = vi.mocked(axiosInstance.get).getMockImplementation()!
  const letterhead = {
    image: null, logo: null, name_ar: ['جي إس ترانس', 'يونايتد'], name_en: ['GS', 'Trans United'], cities_ar: 'جدة', cities_en: 'Jeddah',
    registrations: [{ icon: 'id-card', label: 'C.R.', number: '4030123456' }],
  }
  vi.mocked(axiosInstance.get).mockImplementation(async (url, config) => (url === '/management/letterhead' ? { data: letterhead } : get(url, config)))

  await user.click(await screen.findByTitle('طباعة العقد'))
  await waitFor(() => expect(usePrintReceiptStore.getState().data).not.toBeNull())
  render(<PrintableReceipt />)
  expect(screen.getByText('يونايتد')).toBeInTheDocument()
  expect(screen.getByText('Trans United')).toBeInTheDocument()
  expect(screen.getByText(/4030123456/)).toBeInTheDocument()
  await waitFor(() => expect(window.print).toHaveBeenCalled())
})
