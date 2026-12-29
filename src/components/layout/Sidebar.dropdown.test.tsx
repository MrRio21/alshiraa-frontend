import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { useAuthStore } from '@/store/authStore'

vi.mock('@/features/yards/hooks/useCurrentYard', () => ({ useIsOnlyYard: () => false }))
vi.mock('react-i18next', async (original) => ({
  ...(await original<typeof import('react-i18next')>()),
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'ar' } }),
}))

describe('yard accounts dropdown', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }))
    useAuthStore.setState({
      isSessionReady: true,
      hasPermission: () => true,
      hasAnyPermission: () => true,
      hasRole: () => false,
    } as never)
  })

  it('stays closed on its own page, opens on click and closes once a page is picked', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/accounting/yard-invoices']}>
          <Sidebar />
        </MemoryRouter>
      </QueryClientProvider>,
    )
    const group = () => screen.getByRole('button', { name: /yards\.accounts/, hidden: true })
    const receipts = () => screen.queryByRole('link', { name: 'yards.receipts', hidden: true })

    expect(group()).toHaveAttribute('aria-expanded', 'false')
    expect(group()).toHaveTextContent('yards.invoices')
    expect(receipts()).toBeNull()

    fireEvent.click(group())
    fireEvent.click(receipts()!)

    expect(group()).toHaveAttribute('aria-expanded', 'false')
    expect(group()).toHaveTextContent('yards.receipts')
  })
})
