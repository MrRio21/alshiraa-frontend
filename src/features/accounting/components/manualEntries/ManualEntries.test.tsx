import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { manualEntriesService } from '../../api/manualEntriesService'
import type { ManualEntry, ManualEntryAccountOption } from '../../types/manualEntry.type'
import { ManualEntriesPage } from './ManualEntriesPage'

vi.mock('@/features/transport/components/shared/TransportVehicleSelect', () => ({ TransportVehicleSelect: () => <div>vehicle-select</div> }))

const ACCOUNTS: ManualEntryAccountOption[] = [
  { id: 51, code: '5002006', name: 'وقود' },
  { id: 52, code: '5002007', name: 'إيجار' },
]

const entry: ManualEntry = {
  id: 1, number: 'JV-000001', entry_date: '2026-12-14', description: 'تصحيح تبويب', reference: null, total: '300.00',
  has_attachment: false, attachment_name: null, status: 'active', cancel_reason: null, cancelled_at: null, created_at: null,
}

const page = (items: ManualEntry[]) => ({
  data: items,
  meta: { current_page: 1, last_page: 1, per_page: 20, total: items.length, from: 1, to: items.length },
  links: { first: null, last: null, prev: null, next: null },
})

function renderPage(permissions: string[]) {
  seedAuthUser({ roles: ['admin'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter><ManualEntriesPage /></MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('manual entries', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(manualEntriesService, 'accounts').mockResolvedValue(ACCOUNTS)
  })

  it('records a balanced entry only, showing the difference until it balances', async () => {
    vi.spyOn(manualEntriesService, 'list').mockResolvedValue(page([]) as never)
    const add = vi.spyOn(manualEntriesService, 'add').mockResolvedValue(entry)
    const user = userEvent.setup()
    renderPage(['manual-entries.index', 'manual-entries.store'])

    await user.click(await screen.findByRole('button', { name: 'قيد يدوي جديد' }))
    const dialog = await screen.findByRole('dialog')
    await within(dialog).findAllByRole('option', { name: /وقود/ })
    await user.type(within(dialog).getByLabelText('البيان'), 'تصحيح تبويب')
    await user.selectOptions(within(dialog).getByLabelText('الحساب 1'), '51')
    await user.type(within(dialog).getByLabelText('مدين 1'), '300')
    await user.selectOptions(within(dialog).getByLabelText('الحساب 2'), '52')
    await user.type(within(dialog).getByLabelText('دائن 2'), '200')
    expect(within(dialog).getByText(/الفرق/)).toHaveTextContent('100')
    expect(within(dialog).getByRole('button', { name: 'تسجيل القيد' })).toBeDisabled()

    await user.clear(within(dialog).getByLabelText('دائن 2'))
    await user.type(within(dialog).getByLabelText('دائن 2'), '300')
    expect(within(dialog).getByText('متوازن')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'تسجيل القيد' }))
    await waitFor(() => expect(add).toHaveBeenCalledWith(expect.objectContaining({
      description: 'تصحيح تبويب',
      lines: [
        expect.objectContaining({ account_id: 51, debit: '300', credit: undefined }),
        expect.objectContaining({ account_id: 52, credit: '300', debit: undefined }),
      ],
    })))
  })

  it('shows an entry’s lines and cancels with a reason', async () => {
    vi.spyOn(manualEntriesService, 'list').mockResolvedValue(page([entry]) as never)
    vi.spyOn(manualEntriesService, 'get').mockResolvedValue({
      ...entry,
      lines: [
        { account: { id: 51, code: '5002006', name_ar: 'وقود', name_en: null }, debit: '300.00', credit: '0.00', description: null, vehicle: { id: 3, plate_number: 'ABC 123' } },
        { account: { id: 52, code: '5002007', name_ar: 'إيجار', name_en: null }, debit: '0.00', credit: '300.00', description: null, vehicle: null },
      ],
    })
    const cancel = vi.spyOn(manualEntriesService, 'cancel').mockResolvedValue({ ...entry, status: 'cancelled' })
    const user = userEvent.setup()
    renderPage(['manual-entries.index', 'manual-entries.cancel'])

    expect(screen.queryByRole('button', { name: 'قيد يدوي جديد' })).not.toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: 'عرض JV-000001' }))
    expect(await screen.findByText('ABC 123')).toBeInTheDocument()
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'رجوع' }))

    await user.click(screen.getByRole('button', { name: 'إلغاء JV-000001' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('button', { name: 'تأكيد الإلغاء' })).toBeDisabled()
    await user.type(within(dialog).getByLabelText('سبب الإلغاء'), 'قيد غلط')
    await user.click(within(dialog).getByRole('button', { name: 'تأكيد الإلغاء' }))
    await waitFor(() => expect(cancel).toHaveBeenCalledWith(1, 'قيد غلط'))
  })
})
