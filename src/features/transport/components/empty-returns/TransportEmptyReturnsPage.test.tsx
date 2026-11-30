import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { transportEmptyReturnService } from '../../api/transportEmptyReturnService'
import type { TransportEmptyReturnRow } from '../../types/transportEmptyReturn.type'
import { TransportEmptyReturnsPage } from './TransportEmptyReturnsPage'

// The yard list comes from the API; a stub picks yard 9.
vi.mock('@/features/yards/components/YardSelect', () => ({
  YardSelect: ({ onChange }: { onChange: (id: number | null) => void }) => (
    <button type="button" onClick={() => onChange(9)}>
      pick-yard
    </button>
  ),
}))

function makeRow(overrides: Partial<TransportEmptyReturnRow> = {}): TransportEmptyReturnRow {
  return {
    id: 11,
    container_number: 'MSCU1234567',
    container_size: '40HC',
    container_type: 'dry',
    shipment: { id: 7, transaction_number: 'GST0007', client_reference_number: 'REF-7', bl_number: 'BL-7' },
    client: { id: 3, code: 'C3', name: 'عميل أ' },
    transport_order: { id: 5, order_number: 'TO-5' },
    delivery_trip: {
      id: 21,
      trip_number: 'TRP202611291',
      execution_type: 'company',
      driver: { id: 1, name: 'أحمد' },
      vehicle: { id: 2, plate_number: 'ABC 123' },
      carrier: null,
    },
    state: 'pending',
    state_label: 'بانتظار إرجاع الفارغ',
    return_due_date: '2026-12-02',
    days_left: 3,
    delivered_at: '2026-11-28T09:00:00Z',
    delivery_trip_id: 21,
    empty_trip: null,
    empty_trips_count: 0,
    confirmation: null,
    ...overrides,
  }
}

const META = { current_page: 1, last_page: 1, per_page: 20, total: 1, from: 1, to: 1 }
const COUNTS = { pending: 1, returning: 0, awaiting_proof: 1, returned: 0, overdue: 2 }

function renderPage(rows: TransportEmptyReturnRow[], permissions: string[]) {
  seedAuthUser({ roles: ['transport'], permissions })
  const getAll = vi
    .spyOn(transportEmptyReturnService, 'getAll')
    .mockResolvedValue({ data: rows, meta: META, links: {}, counts: COUNTS } as never)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <TransportEmptyReturnsPage />
      </MemoryRouter>
    </QueryClientProvider>
  )
  return getAll
}

const ALL = [
  'transport-empty-returns.index',
  'transport-empty-returns.confirm',
  'transport-empty-returns.undo',
  'transport-trips.store',
]

afterEach(() => {
  vi.restoreAllMocks()
})

describe('TransportEmptyReturnsPage', () => {
  it('lines every row up with the header and offers an empty leg for a pending container', async () => {
    renderPage([makeRow()], ALL)
    const table = await screen.findByTestId('empty-returns-table')
    await within(table).findByText('MSCU1234567')

    const [header, row] = within(table).getAllByRole('row')
    expect(within(row).getAllByRole('cell')).toHaveLength(within(header).getAllByRole('columnheader').length)
    expect(row).toHaveTextContent('GST0007')
    expect(row).toHaveTextContent('TRP202611291')
    expect(within(row).getByRole('button', { name: /إجراء الفارغ/ })).toBeInTheDocument()
  })

  it('asks what happens to the empty first, and our yard needs the reason it is not handed back', async () => {
    renderPage([makeRow()], ALL)
    const createTrip = vi
      .spyOn(transportEmptyReturnService, 'createTrip')
      .mockResolvedValue({ trip: { id: 99 }, container: makeRow({ state: 'returning' }) } as never)
    const user = userEvent.setup()
    const row = (await screen.findByText('MSCU1234567')).closest('tr') as HTMLElement
    await user.click(within(row).getByRole('button', { name: /إجراء الفارغ/ }))

    const dialog = await screen.findByRole('dialog')
    // Nothing to submit until a choice is made.
    expect(within(dialog).queryByRole('button', { name: /إنشاء/ })).toBeNull()
    expect(within(dialog).getByTestId('empty-decision-empty_return')).toBeInTheDocument()
    expect(within(dialog).getByTestId('empty-decision-confirm')).toBeInTheDocument()

    await user.click(within(dialog).getByTestId('empty-decision-company_yard'))
    await user.click(within(dialog).getByRole('button', { name: 'pick-yard' }))
    await user.click(within(dialog).getByRole('button', { name: /إنشاء/ }))
    expect(within(dialog).getByText('اكتب سبب عدم إرجاع الفارغ مباشرة')).toBeInTheDocument()
    expect(createTrip).not.toHaveBeenCalled()

    await user.type(within(dialog).getByLabelText(/سبب عدم إرجاع الفارغ مباشرة/), 'No return appointment today')
    await user.click(within(dialog).getByRole('button', { name: /إنشاء/ }))

    expect(createTrip).toHaveBeenCalledWith(
      11,
      expect.objectContaining({
        destination_type: 'company_yard',
        company_yard_id: 9,
        yard_reason: 'No return appointment today',
        same_fleet: true,
      })
    )
  })

  it('shows why an empty went to our yard', async () => {
    renderPage(
      [
        makeRow({
          state: 'at_yard',
          state_label: 'الفارغ في ساحتنا',
          empty_trip: {
            id: 31,
            trip_number: 'TRP202611291-1',
            status: 'at_yard',
            destination_type: 'company_yard',
            destination_label: 'ساحة الشركة',
            yard_reason: 'ساحة الخط مغلقة',
          },
          empty_trips_count: 1,
        }),
      ],
      ALL
    )
    const row = (await screen.findByText('MSCU1234567')).closest('tr') as HTMLElement

    expect(row).toHaveTextContent('ساحة الخط مغلقة')
    expect(within(row).getByRole('button', { name: /إجراء الفارغ/ })).toBeInTheDocument()
  })

  it('shows the server counts on the tabs and the overdue toggle', async () => {
    renderPage([makeRow()], ALL)
    await screen.findByText('MSCU1234567')

    expect(screen.getByRole('button', { name: /بانتظار الإرجاع/ })).toHaveTextContent('1')
    expect(screen.getByRole('button', { name: /متأخرة عن موعد الرجوع/ })).toHaveTextContent('2')
  })

  it('asks for the proof on a return without one and hides undo without the permission', async () => {
    const getAll = renderPage(
      [
        makeRow({
          state: 'awaiting_proof',
          state_label: 'تم الإرجاع — بانتظار الإثبات',
          days_left: null,
          confirmation: {
            id: 4,
            returned_on: '2026-11-29',
            transport_trip_id: null,
            direct: true,
            has_proof: false,
          },
        }),
      ],
      ['transport-empty-returns.index', 'transport-empty-returns.confirm']
    )
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: /بانتظار الإثبات/ }))

    expect(getAll).toHaveBeenLastCalledWith(expect.objectContaining({ tab: 'awaiting_proof' }))
    const table = screen.getByTestId('empty-returns-table')
    expect(within(table).getByText('تاريخ الإرجاع')).toBeInTheDocument()
    const row = within(table).getAllByRole('row')[1]
    expect(within(row).getByRole('button', { name: /رفع الإثبات/ })).toBeInTheDocument()
    expect(row).toHaveTextContent('تأكيد مباشر')
    expect(within(row).queryByRole('button', { name: 'إلغاء التأكيد' })).toBeNull()
  })

  it('without the trip permission a pending container can only be confirmed directly', async () => {
    renderPage([makeRow()], ['transport-empty-returns.index', 'transport-empty-returns.confirm'])
    const user = userEvent.setup()
    const row = (await screen.findByText('MSCU1234567')).closest('tr') as HTMLElement
    await user.click(within(row).getByRole('button', { name: /إجراء الفارغ/ }))

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).queryByTestId('empty-decision-empty_return')).toBeNull()
    expect(within(dialog).queryByTestId('empty-decision-company_yard')).toBeNull()

    await user.click(within(dialog).getByTestId('empty-decision-confirm'))
    expect(await screen.findByText('تأكيد إرجاع الفارغ بدون رحلة')).toBeInTheDocument()
  })

  it('offers no action on a pending container without either permission', async () => {
    renderPage([makeRow()], ['transport-empty-returns.index'])
    const row = (await screen.findByText('MSCU1234567')).closest('tr') as HTMLElement

    expect(within(row).queryByRole('button', { name: /إجراء الفارغ/ })).toBeNull()
  })
})
