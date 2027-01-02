import { beforeEach, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AxiosError, type AxiosResponse } from 'axios'
import { MemoryRouter } from 'react-router-dom'
import { toast } from 'sonner'
import { useYardChoice } from '@/features/yards/hooks/useCurrentYard'
import * as download from '@/lib/authorizedDownload'
import { axiosInstance } from '@/lib/axios'
import { seedAuthUser } from '@/test/authFixtures'
import { YARD_CONTAINER_REPORTS } from '../constants'
import { YardReportsPage } from './YardReportsPage'

const container = {
  id: 9, entry_number: 'E-9', cargo: 'MSCU1234567', container_type_ar: '40 قدم', container_type_en: '40 ft', container_load: 'full', client_id: 4, client_name_ar: 'شركة النور', client_name_en: null,
  is_walk_in: false, yard_id: 5, yard_name_ar: 'ساحة جدة', yard_name_en: null, place: 'A1-2', bayan_number: 'BY-1', entered_at: '2026-12-01T10:00:00Z', days: 31, stay: 'over30',
  expected_exit_at: '2026-12-28T10:00:00Z', overdue_days: 3, exit_state: null, storage: null, services: '50.00', amount: '50.00',
}
const counts = { total: 1, full: 1, empty: 0, other: 0, overdue: 1 }
const client = { client_key: 'client:4', client_id: 4, client_code: 'C4', client_name_ar: 'شركة النور', client_name_en: null, is_walk_in: false, containers: [container] }
const owed = { total: 1, unpriced: 1, storage: '0.00', services: '50.00', amount: '50.00' }
const results: Record<string, object> = {
  'containers-inside': { rows: [container], totals: counts },
  'client-containers': { rows: [{ ...client, ...counts, oldest_entered_at: container.entered_at, max_days: 31 }], totals: counts },
  'gate-movement': { from: '2026-12-01', to: '2026-12-31', rows: [{ date: '2026-12-05', opening: 7, in: 3, out: 2, closing: 8 }], totals: { opening: 7, in: 3, out: 2, closing: 8 } },
  'overstayed-containers': { rows: [container], totals: counts, stays: { d7: 0, d15: 2, d30: 0, over30: 1 } },
  'unbilled-containers': { rows: [{ ...client, ...owed }], totals: owed },
}
let asked: { report: string; params: Record<string, unknown> }[]

function renderPage(permissions = YARD_CONTAINER_REPORTS, path = '/yard-container-reports') {
  asked = []
  vi.spyOn(axiosInstance, 'get').mockImplementation(async (url, config) => {
    if (url === '/yards/options') return { data: [{ id: 5, code: 'JED', name: 'ساحة جدة' }, { id: 6, code: 'RUH', name: 'ساحة الرياض' }] }
    const report = url.match(/^\/yard-container-reports\/([a-z-]+)$/)?.[1]
    if (!report) return { data: [] }
    asked.push({ report, params: config?.params })
    return { data: { report, as_of: '2026-12-31', ...results[report] } }
  })
  seedAuthUser({ roles: ['employee'], permissions })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}><YardReportsPage /></MemoryRouter>
    </QueryClientProvider>,
  )
}
const last = () => asked[asked.length - 1]

beforeEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  useYardChoice.setState({ yardId: null })
})

it('opens on what the current yard holds, and filters it', async () => {
  const user = userEvent.setup()
  renderPage()

  expect(await screen.findByText('MSCU1234567')).toBeInTheDocument()
  for (const text of ['شركة النور', '40 قدم · ممتلئة', 'A1-2', '3 يوم']) expect(screen.getByText(text)).toBeInTheDocument()
  expect(last()).toEqual({ report: 'containers-inside', params: expect.objectContaining({ yard_id: 5, cargo_type: 'container' }) })

  await user.selectOptions(screen.getByLabelText('مدة البقاء'), 'over30')
  await waitFor(() => expect(last().params).toMatchObject({ stay: 'over30' }))
  await user.selectOptions(screen.getByLabelText('الساحة'), '')
  await waitFor(() => expect(last().params.yard_id).toBeUndefined())
  expect(await screen.findByRole('columnheader', { name: 'الساحة' })).toBeInTheDocument()
})

it('opens a client on their containers', async () => {
  const user = userEvent.setup()
  renderPage(undefined, '/yard-container-reports?report=client-containers')

  const name = await screen.findByRole('button', { name: 'شركة النور' })
  expect(screen.queryByText('MSCU1234567')).not.toBeInTheDocument()
  await user.click(name)
  expect(screen.getByText('MSCU1234567')).toBeInTheDocument()
})

it('shows the movement of a period, the long stays and what is not invoiced', async () => {
  const user = userEvent.setup()
  renderPage()

  await user.click(await screen.findByRole('tab', { name: 'حركة الدخول والخروج' }))
  const day = (await screen.findByText('05/12/2026')).closest('tr') as HTMLElement
  expect(within(day).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['05/12/2026', '7', '3', '2', '8'])
  const { from, to } = last().params as { from: string; to: string }
  expect((Date.parse(to) - Date.parse(from)) / 86_400_000).toBe(29)

  await user.click(screen.getByRole('tab', { name: 'المتأخرة وطويلة البقاء' }))
  await user.click(await screen.findByRole('button', { name: /8 – 15 يوم/ }))
  await waitFor(() => expect(last()).toMatchObject({ report: 'overstayed-containers', params: { stay: 'd15' } }))

  await user.click(screen.getByRole('tab', { name: 'المستحق غير المفوتر' }))
  expect(await screen.findByText(/1 بدون سعر تخزين/)).toBeInTheDocument()
  expect(last().params.stay).toBeUndefined()
})

it('exports what is shown, and offers only the reports allowed', async () => {
  const user = userEvent.setup()
  const file = vi.spyOn(download, 'downloadAuthorizedFile').mockResolvedValue(new Blob(['x']))
  const save = vi.spyOn(download, 'saveBlobAsFile').mockImplementation(() => {})
  renderPage(['yard-reports.client-containers'])

  await screen.findByRole('button', { name: 'شركة النور' })
  expect(screen.getAllByRole('tab')).toHaveLength(1)
  await user.click(screen.getByRole('button', { name: 'تصدير Excel' }))
  await waitFor(() => expect(save).toHaveBeenCalledWith(expect.any(Blob), 'حاويات العملاء.xlsx'))
  expect(file).toHaveBeenCalledWith('/yard-container-reports/client-containers/excel', expect.objectContaining({ yard_id: 5 }))
})

it('says why a report cannot be printed', async () => {
  const user = userEvent.setup()
  const shown = vi.spyOn(toast, 'error').mockReturnValue('')
  const refusal = new Blob([JSON.stringify({ message: 'التقرير أكبر من أن يُطبع' })], { type: 'application/json' })
  vi.spyOn(download, 'downloadAuthorizedFile').mockRejectedValue(new AxiosError('422', undefined, undefined, undefined, { status: 422, data: refusal } as AxiosResponse))
  renderPage()

  await screen.findByText('MSCU1234567')
  await user.click(screen.getByRole('button', { name: 'طباعة PDF' }))
  await waitFor(() => expect(shown).toHaveBeenCalledWith('التقرير أكبر من أن يُطبع'))
})
