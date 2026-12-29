import { beforeEach, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { getModuleIdFromPath } from '@/config/moduleNavigation'
import { axiosInstance } from '@/lib/axios'
import { seedAuthUser } from '@/test/authFixtures'
import { clientService } from '../api/clientService'
import type { Client } from '../types/client.type'
import { ClientFormPage } from './ClientFormPage'

beforeEach(() => {
  vi.restoreAllMocks()
  seedAuthUser({ roles: ['super-admin'], permissions: [] })
  vi.spyOn(axiosInstance, 'get').mockResolvedValue({ data: [] })
})

/** The client's type and number, needed before its name. */
async function identify(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('radio', { name: 'شركة' }))
  await user.type(screen.getByLabelText(/السجل التجاري/), '1010101010')
}

function renderForm(basePath: '/clients' | '/yard-clients') {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[`${basePath}/create`]}>
        <Routes>
          <Route path={`${basePath}/create`} element={<ClientFormPage basePath={basePath} />} />
          <Route path="/yard-clients/7" element={<p>saved in yard</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

it('adds a client from the yards module and stays in it', async () => {
  const create = vi.spyOn(clientService, 'create').mockResolvedValue({ id: 7 } as Client)
  const user = userEvent.setup()
  renderForm('/yard-clients')

  expect(screen.getByRole('link', { name: 'العملاء' })).toHaveAttribute('href', '/yard-clients')
  await identify(user)
  await user.type(screen.getByPlaceholderText('شركة العميل'), 'عميل الساحة')
  await user.click(screen.getByRole('button', { name: 'إنشاء العميل' }))

  await waitFor(() => expect(create).toHaveBeenCalled())
  expect(create.mock.calls[0][0]).toMatchObject({ legal_type: 'company', commercial_registration: '1010101010', identity_number: null, works_with_yards: true, works_with_transport: false, credit_days: 0 })
  expect(await screen.findByText('saved in yard')).toBeInTheDocument()
  expect(getModuleIdFromPath('/yard-clients/create')).toBe('yards')
})

it('asks a credit client for the credit days and sends none for a cash one', async () => {
  const create = vi.spyOn(clientService, 'create').mockResolvedValue({ id: 7 } as Client)
  const user = userEvent.setup()
  renderForm('/yard-clients')
  await identify(user)
  await user.type(screen.getByPlaceholderText('شركة العميل'), 'عميل الساحة')
  expect(screen.getByRole('radio', { name: 'نقدي' })).toBeChecked()
  expect(screen.queryByPlaceholderText('30')).not.toBeInTheDocument()

  await user.click(screen.getByRole('radio', { name: 'آجل' }))
  await user.click(screen.getByRole('button', { name: 'إنشاء العميل' }))
  expect(await screen.findByText('أدخل أيام الائتمان للعميل الآجل')).toBeInTheDocument()
  expect(create).not.toHaveBeenCalled()

  await user.type(screen.getByPlaceholderText('30'), '45')
  await user.click(screen.getByRole('radio', { name: 'نقدي' }))
  await user.click(screen.getByRole('button', { name: 'إنشاء العميل' }))
  await waitFor(() => expect(create).toHaveBeenCalled())
  expect(create.mock.calls[0][0]).toMatchObject({ credit_days: 0, credit_limit: 0 })
  expect(create.mock.calls[0][0]).not.toHaveProperty('payment_type')
})

it('sends the credit days of a credit client', async () => {
  const create = vi.spyOn(clientService, 'create').mockResolvedValue({ id: 7 } as Client)
  const user = userEvent.setup()
  renderForm('/yard-clients')
  await identify(user)
  await user.type(screen.getByPlaceholderText('شركة العميل'), 'عميل الساحة')
  await user.click(screen.getByRole('radio', { name: 'آجل' }))
  await user.type(screen.getByPlaceholderText('30'), '45')
  await user.click(screen.getByRole('button', { name: 'إنشاء العميل' }))
  await waitFor(() => expect(create).toHaveBeenCalled())
  expect(create.mock.calls[0][0]).toMatchObject({ credit_days: 45 })
})

it('leaves the main client form without the payment choice', () => {
  renderForm('/clients')
  expect(screen.queryByRole('radio', { name: 'نقدي' })).not.toBeInTheDocument()
  expect(screen.getByPlaceholderText('30')).toBeInTheDocument()
})

it('leaves the credit to who may give it', async () => {
  seedAuthUser({ roles: ['employee'], permissions: ['yard-clients.store'] })
  const create = vi.spyOn(clientService, 'create').mockResolvedValue({ id: 7 } as Client)
  const user = userEvent.setup()
  renderForm('/yard-clients')
  expect(screen.queryByRole('radio', { name: 'آجل' })).not.toBeInTheDocument()
  expect(screen.queryByPlaceholderText('30')).not.toBeInTheDocument()
  expect(screen.getByText(/ويحدد المدير التعامل الآجل/)).toBeInTheDocument()

  await identify(user)
  await user.type(screen.getByPlaceholderText('شركة العميل'), 'عميل الساحة')
  await user.click(screen.getByRole('button', { name: 'إنشاء العميل' }))
  await waitFor(() => expect(create).toHaveBeenCalled())
  expect(create.mock.calls[0][0]).not.toHaveProperty('credit_days')
})
