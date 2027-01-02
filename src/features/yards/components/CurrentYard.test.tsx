import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { Sidebar } from '@/components/layout/Sidebar'
import { YardEntriesListPage } from '@/features/yard-entries/components/YardEntriesListPage'
import { YardEntryFormPage } from '@/features/yard-entries/components/YardEntryFormPage'
import { YardOutboundPage } from '@/features/yard-entries/components/YardOutboundPage'
import { axiosInstance } from '@/lib/axios'
import { seedAuthUser } from '@/test/authFixtures'
import { useYardChoice } from '../hooks/useCurrentYard'
import { YardDashboardPage } from './dashboard/YardDashboardPage'
import { YardDetailPage } from './YardDetailPage'

const JEDDAH = { id: 5, code: 'JED', name: 'ساحة جدة', name_ar: 'ساحة جدة', city_id: 1, is_active: true }
const RIYADH = { id: 6, code: 'RUH', name: 'ساحة الرياض', name_ar: 'ساحة الرياض', city_id: 2, is_active: true }
const summary = { total: 0, occupied: 0, available: 0 }

let requests: { url: string; yardId: unknown }[]
const yardsAsked = (url: string) => [...new Set(requests.filter((r) => r.url === url).map((r) => r.yardId))]

function renderAt(path: string, yards: (typeof JEDDAH)[]) {
  requests = []
  vi.spyOn(axiosInstance, 'get').mockImplementation(async (url, config) => {
    requests.push({ url, yardId: config?.params?.yard_id })
    if (url === '/yards/options') return { data: yards }
    if (url === '/yards') return { data: { items: yards, pagination: { total: yards.length, current_page: 1, last_page: 1, per_page: 2 } } }
    const map = url.match(/^\/yards\/(\d+)\/map$/)
    if (map) return { data: { yard_id: Number(map[1]), summary, zones: [], unzoned: { summary, slots: [] } } }
    const one = url.match(/^\/yards\/(\d+)$/)
    if (one) return { data: yards.find((yard) => yard.id === Number(one[1])) }
    return { data: [] }
  })
  seedAuthUser({ roles: ['super-admin'], permissions: [] })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>
        <Sidebar />
        <Routes>
          <Route path="/yards/dashboard" element={<YardDashboardPage />} />
          <Route path="/yards/outbound" element={<YardOutboundPage />} />
          <Route path="/yards/:id" element={<YardDetailPage />} />
          <Route path="/yard-entries" element={<YardEntriesListPage />} />
          <Route path="/yard-entries/new" element={<YardEntryFormPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const yardChoice = () => screen.queryByRole('combobox', { name: /^الساحة/ })

describe('the current yard', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    useYardChoice.setState({ yardId: null })
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }))
  })

  afterEach(() => vi.unstubAllGlobals())

  it('makes the only yard the home page, with its own figures and nothing to choose', async () => {
    const user = userEvent.setup()
    renderAt('/yards/dashboard', [JEDDAH])

    expect(await screen.findByRole('heading', { name: 'ساحة جدة' })).toBeInTheDocument()
    // It opens on the map.
    expect(screen.getByRole('button', { name: 'الخريطة والمناطق' })).toHaveAttribute('aria-pressed', 'true')
    await waitFor(() => expect(requests.some((r) => r.url === '/yards/5/map')).toBe(true))
    await user.click(screen.getByRole('button', { name: 'نظرة عامة' }))
    await waitFor(() => expect(yardsAsked('/yard-exits')).toEqual([5]))
    expect(yardsAsked('/yard-entries')).toEqual([5])
    expect(yardChoice()).not.toBeInTheDocument()
    await waitFor(() => expect(document.querySelector('a[href$="/yards"]')).toBeNull())
  })

  it('opens the only yard at the home page', async () => {
    renderAt('/yards/5', [JEDDAH])
    // The details page has a delete button; the home page adds a yard.
    expect(await screen.findByRole('link', { name: 'إضافة ساحة' })).toBeInTheDocument()
  })

  it.each(['/yard-entries', '/yard-entries/new', '/yards/outbound'])('%s does not ask for the only yard', async (path) => {
    renderAt(path, [JEDDAH])
    await screen.findByRole('heading', { level: 1 })
    if (path !== '/yard-entries/new') await waitFor(() => expect(yardsAsked('/yard-entries')).toEqual([5]))
    else await waitFor(() => expect(requests.some((r) => r.url === '/yards/5/map')).toBe(true))
    expect(yardChoice()).not.toBeInTheDocument()
  })

  it('offers the choice once a second yard is registered, and every screen follows it', async () => {
    const user = userEvent.setup()
    renderAt('/yards/dashboard', [RIYADH, JEDDAH])

    // The first registered yard, not the first by name.
    expect(await screen.findByRole('heading', { name: 'ساحة جدة' })).toBeInTheDocument()
    await waitFor(() => expect(document.querySelector('a[href$="/yards"]')).not.toBeNull())
    requests = []
    await user.selectOptions(yardChoice()!, '6')
    expect(await screen.findByRole('heading', { name: 'ساحة الرياض' })).toBeInTheDocument()
    await waitFor(() => expect(requests.some((r) => r.url === '/yards/6/map')).toBe(true))
    await user.click(screen.getByRole('button', { name: 'نظرة عامة' }))
    await waitFor(() => expect(yardsAsked('/yard-exits')).toEqual([6]))
    expect(yardsAsked('/yard-entries')).toEqual([6])

    await user.click(screen.getByRole('link', { name: 'تسجيل دخول' }))
    expect(await screen.findByRole('combobox', { name: /^الساحة/ })).toHaveValue('6')
  })

  it('sets the prices of a yard from its own tab, with no separate page in the menu', async () => {
    const user = userEvent.setup()
    renderAt('/yards/6', [JEDDAH, RIYADH])
    await user.click(await screen.findByRole('button', { name: 'الأسعار والخدمات' }))

    await waitFor(() => expect(yardsAsked('/yard-service-rates')).toEqual([6]))
    expect(screen.getByRole('button', { name: 'إضافة' })).toBeInTheDocument()
    expect(document.querySelector('a[href="/yard-services"]')).not.toBeNull()
    expect(document.querySelector('a[href="/yard-service-rates"]')).toBeNull()
  })

  it('can still list the entries of all yards together', async () => {
    const user = userEvent.setup()
    renderAt('/yard-entries', [JEDDAH, RIYADH])
    await waitFor(() => expect(yardsAsked('/yard-entries')).toEqual([5]))
    expect(screen.queryByRole('columnheader', { name: 'الساحة' })).not.toBeInTheDocument()

    requests = []
    await user.selectOptions(yardChoice()!, 'كل الساحات')
    await waitFor(() => expect(yardsAsked('/yard-entries')).toEqual([undefined]))
    expect(screen.getByRole('columnheader', { name: 'الساحة' })).toBeInTheDocument()
  })
})
