import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { API_CONFIG } from '@/lib/apiConfig'
import * as echo from '@/lib/echo'
import { RealtimeNotificationsBridge } from './RealtimeNotificationsBridge'

vi.mock('@/lib/webPush', () => ({ syncPushSubscription: vi.fn() }))

function Page({ name, to }: { name: string; to: string }) {
  return (
    <div>
      <h1>{name}</h1>
      <Link to={to}>go</Link>
    </div>
  )
}

describe('the realtime connection', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.setItem(API_CONFIG.storageKeys.token, 'token-1')
  })

  it('connects once and keeps the same connection from page to page, home included', async () => {
    vi.spyOn(echo, 'isReverbConfigured').mockReturnValue(true)
    const unsubscribe = vi.fn()
    const subscribe = vi.spyOn(echo, 'subscribeUserChannel').mockReturnValue(unsubscribe)
    seedAuthUser({ id: 5 })
    const user = userEvent.setup()

    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/ar']}>
          <RealtimeNotificationsBridge />
          <Routes>
            <Route path="/ar" element={<Page name="home" to="/ar/yards" />} />
            <Route path="/ar/yards" element={<Page name="yards" to="/ar/accounting" />} />
            <Route path="/ar/accounting" element={<Page name="accounting" to="/ar" />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(await screen.findByText('home')).toBeInTheDocument()
    for (const next of ['yards', 'accounting', 'home']) {
      await user.click(screen.getByRole('link', { name: 'go' }))
      expect(await screen.findByText(next)).toBeInTheDocument()
    }

    expect(subscribe).toHaveBeenCalledTimes(1)
    expect(subscribe).toHaveBeenCalledWith(5, 'token-1', expect.any(Function))
    expect(unsubscribe).not.toHaveBeenCalled()
  })
})
