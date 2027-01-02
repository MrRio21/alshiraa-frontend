import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { axiosInstance } from '@/lib/axios'
import { yardMapService } from '@/features/yards/api/yardMapService'
import type { YardMap, YardMapSlot } from '@/features/yards/types/yardMap.type'
import { yardEntryBatchService } from '../api/yardEntryBatchService'
import { yardEntryService } from '../api/yardEntryService'
import type { YardEntry } from '../types/yardEntry.type'
import { YardEntryFormPage } from './YardEntryFormPage'
import { YardInboundPage } from './YardInboundPage'
import { previewEntryNumber } from '../utils/entryNumber'

/** Three levels high, the first `filled` of them taken. */
function slot(id: number, code: string, filled: number): YardMapSlot {
  return {
    id, slot_code: code, position: id, max_levels: 3, status: filled === 3 ? 'occupied' : 'available',
    levels: [1, 2, 3].map((level) => ({ level, label: `${code}-${level}`, status: level <= filled ? 'occupied' : 'available', entry: null })),
  }
}

const summary = { total: 6, occupied: 1, available: 5 }
const map: YardMap = {
  yard_id: 5, summary,
  zones: [{ id: 1, code: 'A', name_ar: 'منطقة الحاويات', name_en: null, slots_count: 2, max_levels: 3, summary, slots: [slot(10, 'A1', 1), slot(20, 'A2', 0)] }],
  unzoned: { summary: { total: 0, occupied: 0, available: 0 }, slots: [] },
}

/** A2 is full, so the next levels of A1 are open. */
const stackingMap: YardMap = { ...map, zones: [{ ...map.zones[0], slots: [slot(10, 'A1', 1), slot(20, 'A2', 3)] }] }

/** Without permissions: a super admin, who has them all. */
function renderAt(path: string, permissions?: string[]) {
  seedAuthUser(permissions ? { roles: ['employee'], permissions } : { roles: ['super-admin'], permissions: [] })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/yard-entries/new" element={<YardEntryFormPage />} />
          <Route path="/yard-entries/:id/edit" element={<YardEntryFormPage />} />
          <Route path="/yards/inbound" element={<YardInboundPage />} />
          <Route path="*" element={<p>saved</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

const CLIENTS = [{ id: 4, name: 'شركة النور' }]

/** Every entry needs an owner. */
async function chooseClient(user: ReturnType<typeof userEvent.setup>) {
  await screen.findByRole('option', { name: 'شركة النور' })
  await user.selectOptions(screen.getByDisplayValue('— اختر العميل —'), '4')
}

describe('yard check-in', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    vi.spyOn(axiosInstance, 'get').mockImplementation(async (url) =>
      ({ data: url === '/yards/options' ? [{ id: 5, code: 'Y5', name: 'ساحة جدة' }] : url === '/clients/options' ? CLIENTS : [] }))
    vi.spyOn(yardEntryService, 'nextNumber').mockResolvedValue('26122609')
    vi.spyOn(yardMapService, 'map').mockResolvedValue(map)
  })

  it('checks a container in from the map with the agreed price', async () => {
    vi.spyOn(yardMapService, 'map').mockResolvedValue(stackingMap)
    const create = vi.spyOn(yardEntryService, 'create').mockResolvedValue({ id: 9, yard_id: 5 } as YardEntry)
    const user = userEvent.setup()
    renderAt('/yard-entries/new?yard_id=5&yard_slot_id=10')

    expect(await screen.findByText(/A1-2 —/)).toBeInTheDocument()
    expect(screen.getByRole('status', { name: 'كود الدخول' })).toHaveTextContent('A1-2-26122609')
    await user.type(screen.getByLabelText('رقم الحاوية'), 'MSCU1')
    await user.type(screen.getByLabelText('رقم البيان'), 'BYN-778')
    await user.click(screen.getByRole('button', { name: 'تسجيل الدخول' }))
    expect(create).not.toHaveBeenCalled()
    expect(await screen.findByText(/اختر العميل، أو سجّل بيانات/)).toBeInTheDocument()
    await chooseClient(user)
    await user.click(screen.getByRole('button', { name: 'تسجيل الدخول' }))
    expect(await screen.findAllByText('هذا الحقل مطلوب')).toHaveLength(3)
    expect(create).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText(/مدة الاتفاق/), '10')
    await user.type(screen.getByLabelText(/سعر المدة كلها/), '150')
    await user.type(screen.getByLabelText(/سعر اليوم الإضافي/), '30')
    await user.click(screen.getByRole('button', { name: 'تسجيل الدخول' }))

    await waitFor(() => expect(create).toHaveBeenCalled())
    const sent = create.mock.calls[0][0]
    expect(sent).toMatchObject({
      client_id: 4, yard_id: 5, yard_slot_id: 10, slot_level: 2, cargo_type: 'container', container_number: 'MSCU1', bayan_number: 'BYN-778',
      agreed_days: 10, agreed_price: 150, extra_day_rate: 30, free_days: 0, price: null,
    })
    expect(sent).not.toHaveProperty('expected_exit_at')
    // The server makes the number.
    expect(sent).not.toHaveProperty('entry_number')
  })

  it('takes the details of a person in place of a client, without asking for a driver again', async () => {
    const create = vi.spyOn(yardEntryService, 'create').mockResolvedValue({ id: 9, yard_id: 5, entry_number: '26122609' } as YardEntry)
    const user = userEvent.setup()
    renderAt('/yard-entries/new')

    await user.click(await screen.findByRole('radio', { name: 'حسب أسعار الساحة' }))
    expect(screen.getByRole('button', { name: 'السائق والمركبة' })).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'عميل نقدي غير مسجل' }))
    expect(screen.queryByRole('button', { name: 'السائق والمركبة' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'تسجيل وإدخال التالي' }))
    for (const message of ['اكتب اسم العميل', 'اكتب رقم الهاتف', 'اكتب رقم الهوية']) expect(await screen.findByText(message)).toBeInTheDocument()
    expect(create).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText(/^الاسم/), 'أحمد سالم')
    await user.type(screen.getByLabelText(/^رقم الهاتف/), '0501234567')
    await user.type(screen.getByLabelText(/^رقم الهوية/), '2345678901')
    await user.click(screen.getByRole('button', { name: 'تسجيل وإدخال التالي' }))

    await waitFor(() => expect(create).toHaveBeenCalled())
    expect(create.mock.calls[0][0]).toMatchObject({
      client_id: null, external_customer_name: 'أحمد سالم', external_customer_phone: '0501234567', external_customer_id_number: '2345678901', driver_name: 'أحمد سالم', driver_phone: '0501234567', driver_id_number: '2345678901',
    })
    expect(create.mock.calls[0][0]).not.toHaveProperty('owner_type')
    // The next container is likely from the same person.
    await screen.findByRole('link', { name: '26122609' })
    expect(screen.getByLabelText(/^الاسم/)).toHaveValue('أحمد سالم')
  })

  it('stays on the form for the next container, keeping the yard and the price', async () => {
    vi.spyOn(yardMapService, 'map').mockResolvedValue(stackingMap)
    const create = vi.spyOn(yardEntryService, 'create').mockResolvedValue({ id: 9, yard_id: 5, entry_number: '26122609' } as YardEntry)
    const user = userEvent.setup()
    // The only yard is chosen by itself.
    renderAt('/yard-entries/new?yard_slot_id=10')

    expect(await screen.findByText(/A1-2 —/)).toBeInTheDocument()
    await chooseClient(user)
    await user.type(screen.getByLabelText('رقم الحاوية'), 'MSCU1')
    await user.type(screen.getByLabelText(/مدة الاتفاق/), '10')
    await user.type(screen.getByLabelText(/سعر المدة كلها/), '150')
    await user.type(screen.getByLabelText(/سعر اليوم الإضافي/), '30')
    await user.click(screen.getByRole('button', { name: 'تسجيل وإدخال التالي' }))

    expect(await screen.findByRole('link', { name: '26122609' })).toBeInTheDocument()
    expect(screen.getByLabelText('رقم الحاوية')).toHaveValue('')
    expect(screen.getByLabelText(/سعر المدة كلها/)).toHaveValue('150')
    expect(screen.getByLabelText('المكان')).toHaveTextContent('— بدون مكان —')
    expect(screen.getByLabelText('المكان')).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'تسجيل الدخول' }))
    await waitFor(() => expect(create).toHaveBeenCalledTimes(2))
    expect(create.mock.calls[1][0]).toMatchObject({ yard_id: 5, yard_slot_id: null, container_number: null, agreed_price: 150 })
  })

  it('sends the container type, its load and the ID copy, and views the copy before saving', async () => {
    vi.spyOn(axiosInstance, 'get').mockImplementation(async (url) => ({
      data: url === '/yards/options' ? [{ id: 5, code: 'Y5', name: 'ساحة جدة' }] : url === '/yard-container-types/options' ? [{ id: 2, name: 'مبرد' }] : url === '/clients/options' ? CLIENTS : [],
    }))
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:id', revokeObjectURL: () => undefined }))
    const post = vi.spyOn(axiosInstance, 'post').mockResolvedValue({ data: { id: 9, yard_id: 5 } })
    const user = userEvent.setup()
    renderAt('/yard-entries/new')

    await screen.findByRole('option', { name: 'مبرد' })
    await chooseClient(user)
    await user.selectOptions(screen.getByLabelText('نوع الحاوية'), '2')
    await user.click(screen.getByRole('radio', { name: 'فارغة' }))
    await user.click(screen.getByRole('radio', { name: 'حسب أسعار الساحة' }))
    await user.click(screen.getByRole('button', { name: 'السائق والمركبة' }))
    await user.type(screen.getByLabelText('رقم إقامة السائق'), '2345678901')
    expect(screen.queryByRole('button', { name: 'عرض الهوية' })).not.toBeInTheDocument()
    await user.upload(screen.getByLabelText('صورة هوية السائق'), new File(['x'], 'iqama.jpg', { type: 'image/jpeg' }))
    await user.click(screen.getByRole('button', { name: 'عرض الهوية' }))
    expect(await screen.findByRole('img', { name: 'صورة هوية السائق' })).toHaveAttribute('src', 'blob:id')
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: 'تسجيل الدخول' }))

    await waitFor(() => expect(post).toHaveBeenCalled())
    const form = post.mock.calls[0][1] as FormData
    expect(form.get('container_type_id')).toBe('2')
    expect(form.get('container_load')).toBe('empty')
    expect(form.get('driver_id_number')).toBe('2345678901')
    expect((form.get('driver_id_image') as File).name).toBe('iqama.jpg')
  })

  it('removes the saved ID copy on edit, and keeps a type that was switched off', async () => {
    vi.spyOn(yardEntryService, 'getById').mockResolvedValue({
      id: 9, entry_number: 'YE-9', yard_id: 5, client_id: 4, entry_type: 'standalone', entered_at: '2026-12-01T08:00:00Z', free_days: 0, cargo_type: 'container',
      container_type_id: 7, container_type: { id: 7, name: 'قديم' }, container_load: 'full', driver_id_image_url: '/api/v1/yard-entries/9/driver-id-image', driver_id_image_name: 'iqama.jpg',
    } as unknown as YardEntry)
    const update = vi.spyOn(yardEntryService, 'update').mockResolvedValue({ id: 9 } as YardEntry)
    const user = userEvent.setup()
    renderAt('/yard-entries/9/edit')

    await waitFor(() => expect(screen.getByLabelText('نوع الحاوية')).toHaveValue('7'))
    await user.click(screen.getByRole('button', { name: /السائق والمركبة/ }))
    await user.click(screen.getByRole('button', { name: 'إزالة' }))
    await user.click(screen.getByRole('button', { name: 'حفظ التعديلات' }))
    await waitFor(() => expect(update).toHaveBeenCalled())
    expect(update.mock.calls[0][1]).toMatchObject({ container_type_id: 7, container_load: 'full', remove_driver_id_image: true })
  })

  it('asks for the seal, volume and package count of parcels only', async () => {
    const user = userEvent.setup()
    renderAt('/yard-entries/new')

    await user.click(await screen.findByRole('button', { name: 'البضاعة' }))
    expect(screen.queryByText('رقم الختم')).not.toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'طرود' }))
    for (const label of ['رقم الختم', 'الحجم (م³)', 'عدد الطرود']) expect(screen.getByText(label)).toBeVisible()
    expect(screen.queryByRole('button', { name: /الربط بشحنة/ })).not.toBeInTheDocument()
  })

  it('counts on from the next number', () => {
    expect(previewEntryNumber('26122609', undefined, 1)).toBe('26122610')
    expect(previewEntryNumber('26122699', 'A1-2', 1)).toBe('A1-2-261226100')
  })

  it('keeps the old pricing of an entry without an agreement', async () => {
    vi.spyOn(yardEntryService, 'getById').mockResolvedValue({
      id: 9, entry_number: 'YE-9', yard_id: 5, client_id: 4, entry_type: 'standalone', entered_at: '2026-12-01T08:00:00Z', free_days: 3, price: '25.00',
      cargo_type: null, agreed_days: null, is_hazardous: false, is_refrigerated: false, needs_special_handling: false,
    } as unknown as YardEntry)
    const update = vi.spyOn(yardEntryService, 'update').mockResolvedValue({ id: 9 } as YardEntry)
    const user = userEvent.setup()
    renderAt('/yard-entries/9/edit')

    expect(await screen.findByRole('radio', { name: 'حسب أسعار الساحة' })).toBeChecked()
    await user.click(screen.getByRole('button', { name: 'حفظ التعديلات' }))

    await waitFor(() => expect(update).toHaveBeenCalled())
    expect(update.mock.calls[0][1]).toMatchObject({ free_days: 3, price: 25, agreed_days: null, cargo_type: null })
  })

  it('leaves free storage and free time to who may give them', async () => {
    const user = userEvent.setup()
    renderAt('/yard-entries/new', ['yard-entries.store'])
    await user.click(await screen.findByRole('radio', { name: 'حسب أسعار الساحة' }))

    expect(screen.getByRole('option', { name: 'مدفوع' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'مجاني' })).not.toBeInTheDocument()
    expect(screen.queryByText('أيام مجانية')).not.toBeInTheDocument()

    cleanup()
    renderAt('/yard-entries/new', ['yard-entries.store', 'yard-entries.special-price'])
    await user.click(await screen.findByRole('radio', { name: 'حسب أسعار الساحة' }))
    expect(screen.getByRole('option', { name: 'مجاني' })).toBeInTheDocument()
    expect(screen.getByText('أيام مجانية')).toBeInTheDocument()
  })

  it('asks why the day of entry is corrected, and tells who may not that the manager can', async () => {
    vi.spyOn(yardEntryService, 'getById').mockResolvedValue({
      id: 9, entry_number: 'YE-9', yard_id: 5, client_id: 4, entry_type: 'standalone', entered_at: '2026-12-01T08:00:00Z', free_days: 0, price: '25.00',
      cargo_type: null, agreed_days: null, is_hazardous: false, is_refrigerated: false, needs_special_handling: false,
    } as unknown as YardEntry)
    const update = vi.spyOn(yardEntryService, 'update').mockResolvedValue({ id: 9 } as YardEntry)
    const user = userEvent.setup()
    renderAt('/yard-entries/9/edit', ['yard-entries.update', 'yard-entries.correct'])

    const time = await screen.findByLabelText('وقت الدخول')
    await waitFor(() => expect(time).toHaveValue())
    expect(screen.queryByLabelText(/سبب التصحيح/)).not.toBeInTheDocument()
    fireEvent.change(time, { target: { value: '2026-12-05T12:00' } })
    await user.type(await screen.findByLabelText(/سبب التصحيح/), 'سُجل بتاريخ خاطئ')
    await user.click(screen.getByRole('button', { name: 'حفظ التعديلات' }))
    await waitFor(() => expect(update).toHaveBeenCalled())
    expect(update.mock.calls[0][1]).toMatchObject({ correction_reason: 'سُجل بتاريخ خاطئ' })

    cleanup()
    renderAt('/yard-entries/9/edit', ['yard-entries.update'])
    const other = await screen.findByLabelText('وقت الدخول')
    await waitFor(() => expect(other).toHaveValue())
    fireEvent.change(other, { target: { value: '2026-12-05T12:00' } })
    expect(await screen.findByText(/يحتاج موافقة المدير/)).toBeInTheDocument()
    expect(screen.queryByLabelText(/سبب التصحيح/)).not.toBeInTheDocument()
  })

  it('stacks batch rows in one slot and lets a row change its own price', async () => {
    vi.spyOn(yardMapService, 'map').mockResolvedValue(stackingMap)
    const create = vi.spyOn(yardEntryBatchService, 'create').mockResolvedValue([])
    const user = userEvent.setup()
    renderAt('/yards/inbound')

    await user.type(await screen.findByLabelText(/مدة الاتفاق/), '10')
    await user.type(screen.getByLabelText(/سعر المدة كلها/), '150')
    await user.type(screen.getByLabelText(/سعر اليوم الإضافي/), '30')
    await chooseClient(user)
    await user.click(screen.getByRole('button', { name: 'إضافة صف' }))
    await user.click(screen.getByRole('button', { name: 'إضافة صف' }))

    expect(['26122609', '26122610', '26122611'].every((number) => screen.queryByText(number))).toBe(true)
    const places = () => screen.getAllByRole('combobox', { name: 'المكان' })
    await waitFor(() => expect(places()[0]).toBeEnabled())
    await user.selectOptions(places()[0], '10')
    await user.selectOptions(places()[1], '10')
    expect(places().slice(0, 2).map((s) => (s as HTMLSelectElement).selectedOptions[0].text)).toEqual(['A1-2', 'A1-3'])
    expect(['A1-2-26122609', 'A1-3-26122610', '26122611'].every((number) => screen.queryByText(number))).toBe(true)
    // A1 is now full for the third row.
    expect(within(places()[2]).queryByRole('option', { name: /A1/ })).not.toBeInTheDocument()

    await user.type(screen.getAllByLabelText('سعر المدة')[1], '200')
    await user.click(screen.getByRole('button', { name: 'تسجيل دخول الدفعة' }))

    await waitFor(() => expect(create).toHaveBeenCalled())
    expect(create.mock.calls[0][0].entries[0]).not.toHaveProperty('entry_number')
    expect(create.mock.calls[0][0].entries).toMatchObject([
      { yard_slot_id: 10, slot_level: 2, agreed_days: 10, agreed_price: 150, extra_day_rate: 30 },
      { yard_slot_id: 10, slot_level: 3, agreed_days: 10, agreed_price: 200, extra_day_rate: 30 },
      { yard_slot_id: null, slot_level: null, agreed_price: 150 },
    ])
  })

  it('sends the shared data once, and lets a row add its own', async () => {
    const create = vi.spyOn(yardEntryBatchService, 'create').mockResolvedValue([])
    const user = userEvent.setup()
    renderAt('/yards/inbound')

    await user.type(await screen.findByLabelText('رقم البيان'), 'BYN-778')
    await chooseClient(user)
    await user.click(screen.getByRole('button', { name: 'السائق والمركبة' }))
    await user.type(screen.getByLabelText('رقم إقامة السائق'), '2345')
    await user.click(screen.getByRole('radio', { name: 'حسب أسعار الساحة' }))
    await user.click(screen.getByRole('button', { name: 'إضافة صف' }))
    await user.click(screen.getAllByRole('button', { name: 'تفاصيل الصف' })[1])
    await user.type(screen.getByLabelText('الوزن (كجم)'), '1200')
    await user.click(screen.getByRole('button', { name: 'تسجيل دخول الدفعة' }))

    await waitFor(() => expect(create).toHaveBeenCalled())
    const sent = create.mock.calls[0][0]
    expect(sent).toMatchObject({ yard_id: 5, bayan_number: 'BYN-778', driver_id_number: '2345', cargo_type: 'container', free_days: 0 })
    // A row sends only what it sets, so it never hides the shared data.
    expect(sent.entries).toEqual([{ yard_slot_id: null, slot_level: null }, { yard_slot_id: null, slot_level: null, weight_kg: 1200 }])
  })

  it('gives the rows the free places of a zone, the lowest first', async () => {
    const user = userEvent.setup()
    renderAt('/yards/inbound')
    const placed = () =>
      screen.getAllByRole('combobox', { name: 'المكان' }).map((s) => (s as HTMLSelectElement).selectedOptions[0].text)

    await user.selectOptions(await screen.findByLabelText('توزيع تلقائي على منطقة'), '1')
    expect(placed()).toEqual(['A2-1'])
    for (let i = 0; i < 5; i++) await user.click(screen.getByRole('button', { name: 'إضافة صف' }))
    expect(placed()).toEqual(['A2-1', 'A1-2', 'A2-2', 'A1-3', 'A2-3', '— بدون مكان —'])
    expect(screen.getByRole('alert')).toHaveTextContent('المنطقة لا تكفي')
  })
})
