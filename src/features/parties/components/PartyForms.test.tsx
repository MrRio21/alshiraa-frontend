import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ClientFormPage } from '@/features/clients/components/ClientFormPage'
import { SupplierFormPage } from '@/features/suppliers/components/SupplierFormPage'
import { axiosInstance } from '@/lib/axios'
import { seedAuthUser } from '@/test/authFixtures'
import type { ExistingParty } from '../types/party.type'
import { PartyBalanceCard } from './PartyBalanceCard'

const party = (over: Partial<ExistingParty>): ExistingParty => ({
  id: 7, code: 'X-7', name: 'مسجل من قبل', legal_type: 'person', identity_number: '1234567890',
  commercial_registration: null, tax_number: null, phone: '0500000000', works_with_transport: true, works_with_yards: false, ...over,
} as ExistingParty)

function serve(answers: Record<string, unknown>) {
  vi.spyOn(axiosInstance, 'get').mockImplementation(async (url: string) => ({ data: answers[url] ?? [] }))
  return vi.spyOn(axiosInstance, 'post').mockResolvedValue({ data: party({}) })
}

function show(path: string, element: React.ReactNode, done: string) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path={path} element={element} />
          <Route path={done} element={<p>opened</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.restoreAllMocks()
  seedAuthUser({ roles: ['manager'], permissions: ['clients.store', 'suppliers.store'] })
})

describe('a client or supplier already recorded', () => {
  it.each([
    ['clients', '/yard-clients', 'yards', 'إضافة للساحات', { works_with_transport: true, works_with_yards: false }],
    ['clients', '/clients', 'transport', 'إضافة للنقل', { works_with_transport: false, works_with_yards: true }],
    ['suppliers', '/yard-suppliers', 'yards', 'إضافة للساحات', { works_with_transport: true, works_with_yards: false }],
    ['suppliers', '/suppliers', 'transport', 'إضافة للنقل', { works_with_transport: false, works_with_yards: true }],
  ] as const)('%s from %s is added to %s in one click', async (kind, base, activity, button, sides) => {
    const post = serve({ [`/${kind}/lookup`]: { match: party(sides), similar: [] } })
    const user = userEvent.setup()
    show(`${base}/create`, kind === 'clients' ? <ClientFormPage basePath={base as '/clients'} /> : <SupplierFormPage basePath={base as '/suppliers'} />, `${base}/7`)

    await user.click(screen.getByRole('radio', { name: 'شخص' }))
    await user.type(screen.getByLabelText(/رقم الهوية/), '1234567890')

    const found = await screen.findByTestId('existing-party')
    expect(within(found).getByText('مسجل من قبل')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /إنشاء/ })).not.toBeInTheDocument()
    await user.click(within(found).getByRole('button', { name: button }))

    await waitFor(() => expect(post).toHaveBeenCalledWith(`/${kind}/7/activities`, { activity }))
    expect(await screen.findByText('opened')).toBeInTheDocument()
  })

  it('only opens the one already on this side', async () => {
    serve({ '/clients/lookup': { match: party({}), similar: [] } })
    const user = userEvent.setup()
    show('/clients/create', <ClientFormPage />, '/clients/7')
    await user.click(screen.getByRole('radio', { name: 'شخص' }))
    await user.type(screen.getByLabelText(/رقم الهوية/), '1234567890')
    const found = await screen.findByTestId('existing-party')
    expect(within(found).queryByRole('button')).not.toBeInTheDocument()
    expect(within(found).getByRole('link', { name: 'فتح الصفحة' })).toHaveAttribute('href', '/clients/7')
  })
})

it('does not save a supplier without its number', async () => {
  const post = serve({ '/suppliers/lookup': { match: null, similar: [] }, '/suppliers/next-code': { code: 'SUP-008' } })
  const user = userEvent.setup()
  show('/yard-suppliers/create', <SupplierFormPage basePath="/yard-suppliers" />, '/yard-suppliers/7')
  expect(await screen.findByDisplayValue('SUP-008')).toBeInTheDocument()
  await user.type(screen.getByLabelText(/الاسم بالعربية/), 'مورد جديد')
  await user.click(screen.getByRole('button', { name: 'إنشاء المورد' }))
  expect(await screen.findByText('حدد النوع: شخص أو شركة')).toBeInTheDocument()

  await user.click(screen.getByRole('radio', { name: 'شخص' }))
  await user.click(screen.getByRole('button', { name: 'إنشاء المورد' }))
  expect(await screen.findByText('رقم الهوية أو الإقامة مطلوب')).toBeInTheDocument()
  expect(post).not.toHaveBeenCalled()
})

describe('the balance of a party', () => {
  const card = (balance: unknown) => {
    seedAuthUser({ roles: ['yard-accountant'], permissions: ['yard-invoices.index'] })
    serve({ '/accounting/party-balances/clients/7': balance })
    show('/x', <PartyBalanceCard kind="clients" id={7} />, '/y')
  }

  it('shows transport, the yards and the total', async () => {
    card({ transport: '5000.00', yards: '2000.00', total: '7000.00', by_yard: [], deposits: null })
    expect(await screen.findByTestId('balance-transport')).toHaveTextContent('5,000')
    expect(screen.getByTestId('balance-yards')).toHaveTextContent('2,000')
    expect(screen.getByTestId('balance-total')).toHaveTextContent('7,000')
  })

  it('shows yard staff their yards only', async () => {
    card({ transport: null, yards: '2000.00', total: null, by_yard: [], deposits: null })
    expect(await screen.findByTestId('balance-yards')).toBeInTheDocument()
    expect(screen.queryByTestId('balance-transport')).not.toBeInTheDocument()
    expect(screen.queryByTestId('balance-total')).not.toBeInTheDocument()
  })
})
