import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ServiceFormPage } from './ServiceFormPage'

const { sent } = vi.hoisted(() => ({ sent: { current: null as unknown } }))

vi.mock('@/features/services/hooks/useServices', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useService: () => ({ data: undefined, isLoading: false }),
  useCreateService: () => ({ mutate: (data: unknown) => { sent.current = data }, isPending: false }),
  useUpdateService: () => ({ mutate: vi.fn(), isPending: false }),
}))

describe('ServiceFormPage', () => {
  it('saves a new service active when the status is left as shown', async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <ServiceFormPage />
        </MemoryRouter>
      </QueryClientProvider>
    )
    await userEvent.type(screen.getAllByRole('textbox')[0], 'تخليص')
    await userEvent.click(screen.getByRole('button', { name: /حفظ|إنشاء|إضافة/ }))
    expect(sent.current).toMatchObject({ is_active: true })
  })
})
