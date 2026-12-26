import { beforeEach, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { axiosInstance } from '@/lib/axios'
import { seedAuthUser } from '@/test/authFixtures'
import { YardEntryDetailPage } from './YardEntryDetailPage'

const entry = {
  id: 9, entry_number: 'A1-2-26122001', yard_id: 5, yard: { id: 5, name: 'ساحة جدة' }, entry_type: 'standalone', status: 'active',
  cargo_type: 'container', container_number: 'MSCU1', container_type: { id: 2, name: 'مبرد' }, container_load: 'empty', bayan_number: '319',
  entered_at: '2020-01-01T10:00:00Z', expected_exit_at: '2020-01-05T10:00:00Z', free_days: 0, client: { id: 1, name_ar: 'شركة النور' }, exit: null,
}
const exit = { id: 3, yard_entry_id: 9, exited_at: '2020-01-04T10:00:00Z', storage_days: 3, total_amount: 350, released_to_name: 'أحمد علي' }

function renderPage(data: Record<string, unknown>) {
  vi.spyOn(axiosInstance, 'get').mockImplementation(async (url) => ({ data: url === '/yard-entries/9' ? data : [] }))
  seedAuthUser({ roles: ['employee'], permissions: ['yard-entries.update', 'yard-entries.destroy', 'yard-exits.store', 'yard-exits.update'] })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={['/yard-entries/9']}>
        <Routes>
          <Route path="/yard-entries/:id" element={<YardEntryDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

beforeEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

it('shows the main facts and every field, filled in or not', async () => {
  renderPage(entry)

  for (const text of ['MSCU1', 'مبرد', 'فارغة', 'شركة النور', 'ساحة جدة', '319', 'تجاوز موعد الخروج']) {
    expect(await screen.findByText(text)).toBeInTheDocument()
  }
  for (const text of ['رقم الختم', 'السائق والسيارة', 'التسعير', 'المعاينة', 'المراجع', 'تعليمات خاصة', 'ليست مواد خطرة']) {
    expect(screen.getByText(text)).toBeInTheDocument()
  }
  expect(screen.getByText('رقم الختم').nextElementSibling).toHaveTextContent('—')
  expect(screen.getByRole('button', { name: 'حذف' })).toBeInTheDocument()
})

it('shows the exit and its total once the cargo left', async () => {
  renderPage({ ...entry, status: 'exited', exit })

  expect(await screen.findByText('أحمد علي')).toBeInTheDocument()
  expect(screen.getByText(/350/)).toBeInTheDocument()
  expect(screen.queryByText('تجاوز موعد الخروج')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /تسجيل خروج/ })).not.toBeInTheDocument()
})
