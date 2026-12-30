import { expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { axiosInstance } from '@/lib/axios'
import { seedAuthUser } from '@/test/authFixtures'
import { YardEntryServicesSection } from './YardEntryServicesSection'

const service = (id: number, name: string, price: string | null, code = `s${id}`) => ({ id, code, name, name_ar: name, price, billing_unit: 'fixed', is_active: true })

it('offers every service with its price and adds the chosen one', async () => {
  const user = userEvent.setup()
  const get = vi.spyOn(axiosInstance, 'get').mockImplementation(async (url) => ({
    data: url === '/yard-services/options' ? [service(1, 'تخزين يومي', null, 'daily_storage'), service(3, 'تغليف', '50.00'), service(4, 'تنزيل', null)] : [],
  }))
  const post = vi.spyOn(axiosInstance, 'post').mockResolvedValue({ data: {} })
  seedAuthUser({ roles: ['super-admin'], permissions: [] })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <YardEntryServicesSection entryId={9} yardId={5} locked={false} />
      </MemoryRouter>
    </QueryClientProvider>
  )

  await waitFor(() => expect(get).toHaveBeenCalledWith('/yard-services/options', { params: { yard_id: 5 } }))
  await user.click(await screen.findByRole('button', { name: 'الخدمة' }))
  expect(await screen.findByRole('option', { name: /تغليف.*50/ })).toBeInTheDocument()
  expect(screen.getByRole('option', { name: /تنزيل.*بدون سعر/ })).toHaveAttribute('aria-disabled', 'true')
  expect(screen.queryByRole('option', { name: /تخزين يومي/ })).not.toBeInTheDocument()

  await user.click(screen.getByRole('option', { name: /تغليف/ }))
  await user.click(screen.getByRole('button', { name: 'إضافة' }))
  await waitFor(() => expect(post).toHaveBeenCalledWith('/yard-entries/9/services', { yard_service_id: 3, quantity: 1 }))
})

it('creates a service with its price in place and selects it', async () => {
  const user = userEvent.setup()
  const list: ReturnType<typeof service>[] = []
  vi.spyOn(axiosInstance, 'get').mockImplementation(async (url) => ({ data: url === '/yard-services/options' ? [...list] : [] }))
  const post = vi.spyOn(axiosInstance, 'post').mockImplementation(async (url) => {
    if (url !== '/yard-services') return { data: {} }
    list.push(service(7, 'تنزيل', '120.00'))
    return { data: list[0] }
  })
  seedAuthUser({ roles: ['super-admin'], permissions: [] })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <YardEntryServicesSection entryId={9} yardId={5} locked={false} />
      </MemoryRouter>
    </QueryClientProvider>
  )

  await user.click(await screen.findByRole('button', { name: 'خدمة جديدة' }))
  await user.type(screen.getByPlaceholderText('تغليف'), 'تنزيل')
  await user.type(screen.getByLabelText(/سعر الخدمة/), '120')
  await user.click(screen.getByRole('button', { name: 'إضافة الخدمة' }))
  await waitFor(() => expect(post).toHaveBeenCalledWith('/yard-services', expect.objectContaining({ name_ar: 'تنزيل', price: 120 })))

  expect(await screen.findByText(/المبلغ:.*120/)).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'إضافة' }))
  await waitFor(() => expect(post).toHaveBeenCalledWith('/yard-entries/9/services', { yard_service_id: 7, quantity: 1 }))
})

const charge = { id: 21, yard_entry_id: 9, yard_service_rate_id: 1, yard_service_id: 3, service_code: 's3', service_name: 'تغليف', billing_unit: 'fixed', quantity: '5', unit_rate: '100.00', total_amount: '500.00', notes: null, created_at: '' }

function renderCharges(permissions: string[]) {
  vi.spyOn(axiosInstance, 'get').mockImplementation(async (url) => ({ data: url === '/yard-services/options' ? [] : [charge] }))
  seedAuthUser({ permissions })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <YardEntryServicesSection entryId={9} yardId={5} locked={false} />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

it('leaves removing a recorded service to the manager', async () => {
  renderCharges(['yard-entries.update'])

  expect(await screen.findByText(/حذف خدمة مسجلة أو تقليل كميتها يحتاج موافقة المدير/)).toBeInTheDocument()
  expect(screen.queryByTitle('حذف')).not.toBeInTheDocument()
})

it('asks the manager why a service is removed or lowered', async () => {
  const user = userEvent.setup()
  const remove = vi.spyOn(axiosInstance, 'delete').mockResolvedValue({ data: {} })
  const put = vi.spyOn(axiosInstance, 'put').mockResolvedValue({ data: charge })
  renderCharges(['yard-entries.update', 'yard-entries.special-price'])

  await user.click(await screen.findByTitle('حذف'))
  expect(screen.getByRole('button', { name: 'تأكيد' })).toBeDisabled()
  await user.type(screen.getByLabelText(/السبب/), 'سُجلت بالخطأ')
  await user.click(screen.getByRole('button', { name: 'تأكيد' }))
  await waitFor(() => expect(remove).toHaveBeenCalledWith('/yard-entries/9/services/21', { data: { correction_reason: 'سُجلت بالخطأ' } }))

  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  await user.click(screen.getByRole('button', { name: 'الكمية' }))
  const quantity = screen.getByDisplayValue('5')
  await user.clear(quantity)
  await user.type(quantity, '4')
  await user.click(screen.getByTitle('حفظ'))
  await user.type(await screen.findByLabelText(/السبب/), 'عدد خاطئ')
  await user.click(screen.getByRole('button', { name: 'تأكيد' }))
  await waitFor(() => expect(put).toHaveBeenCalledWith('/yard-entries/9/services/21', { quantity: 4, correction_reason: 'عدد خاطئ' }))
})
