import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AxiosError, type AxiosResponse } from 'axios'
import { MemoryRouter } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { yardMapService } from '../../api/yardMapService'
import type { YardMap, YardMapEntry, YardMapSlot, YardZone } from '../../types/yardMap.type'
import { YardMapPanel } from './YardMapPanel'

const zone: YardZone = {
  id: 1, yard_id: 5, code: 'A', name_ar: 'منطقة الحاويات', name_en: null, slots_count: 3, max_levels: 2, sort_order: 0, is_active: true, notes: null,
}

const entry = (id: number, container: string): YardMapEntry => ({
  id, entry_number: `YE-${id}`, cargo_type: 'container', container_number: container, client_id: 1, client_name_ar: 'شركة النور', client_name_en: null,
  entered_at: '2026-12-01T08:00:00Z', expected_exit_at: null, is_overdue: false, is_hazardous: false, is_refrigerated: false,
})

function slot(position: number, entries: YardMapEntry[]): YardMapSlot {
  return {
    id: position * 10, slot_code: `A${position}`, position, max_levels: 2, status: entries.length === 2 ? 'occupied' : 'available',
    levels: [1, 2].map((level) => ({
      level, label: `A${position}-${level}`, status: entries[level - 1] ? 'occupied' : 'available', entry: entries[level - 1] ?? null,
    })),
  }
}

// A1 is full, A2 holds one on the ground, A3 is empty.
const map: YardMap = {
  yard_id: 5,
  summary: { total: 6, occupied: 3, available: 3 },
  zones: [{
    ...zone,
    summary: { total: 6, occupied: 3, available: 3 },
    slots: [slot(1, [entry(1, 'MSCU1'), entry(2, 'MSCU2')]), slot(2, [entry(3, 'MSCU3')]), slot(3, [])],
  }],
  unzoned: { summary: { total: 0, occupied: 0, available: 0 }, slots: [] },
}

function refusal(message: string, errors: Record<string, unknown>, status = 409) {
  return new AxiosError('refused', undefined, undefined, undefined, { status, data: { success: false, message, errors } } as AxiosResponse)
}

function renderPanel(permissions = ['yard-slots.index', 'yard-slots.store', 'yard-slots.update', 'yard-slots.destroy', 'yard-entries.update']) {
  seedAuthUser({ roles: ['yard'], permissions })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter><YardMapPanel yardId={5} /></MemoryRouter>
    </QueryClientProvider>
  )
}

describe('yard map', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(yardMapService, 'map').mockResolvedValue(map)
    vi.spyOn(yardMapService, 'zones').mockResolvedValue([zone])
  })

  it('creates a zone with its slots and levels', async () => {
    const create = vi.spyOn(yardMapService, 'createZone').mockResolvedValue({ ...zone, id: 2 })
    const user = userEvent.setup()
    renderPanel()

    await user.click(await screen.findByRole('button', { name: 'إضافة منطقة' }))
    const dialog = screen.getByRole('dialog')
    await user.type(within(dialog).getByLabelText(/اسم المنطقة/), 'التانكات')
    await user.type(within(dialog).getByLabelText(/كود المنطقة/), 'b1')
    await user.type(within(dialog).getByLabelText(/عدد المواقع/), '12')
    await user.click(within(dialog).getByRole('radio', { name: '3' }))
    expect(within(dialog).getByText('B1 … B12')).toBeInTheDocument()
    expect(within(dialog).getByText(/36/)).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'حفظ' }))

    expect(create).toHaveBeenCalledWith(5, expect.objectContaining({ code: 'B', name_ar: 'التانكات', slots_count: 12, max_levels: 3 }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('says which slots stop a zone from shrinking and stays open', async () => {
    vi.spyOn(yardMapService, 'updateZone').mockRejectedValue(refusal('المواقع مشغولة', { slots: ['A1', 'A2'] }))
    const user = userEvent.setup()
    renderPanel()

    await user.click(await screen.findByRole('button', { name: 'تعديل المنطقة' }))
    await user.click(screen.getByRole('button', { name: 'حفظ' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('المواقع مشغولة')
    expect(alert).toHaveTextContent('A1, A2')
  })

  it('shows a field error under its field', async () => {
    vi.spyOn(yardMapService, 'updateZone').mockRejectedValue(refusal('بيانات غير صالحة', { code: ['الكود مستخدم'] }, 422))
    const user = userEvent.setup()
    renderPanel()

    await user.click(await screen.findByRole('button', { name: 'تعديل المنطقة' }))
    await user.click(screen.getByRole('button', { name: 'حفظ' }))

    expect(await screen.findByText('الكود مستخدم')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('moves a container to the lowest free level of another slot', async () => {
    const move = vi.spyOn(yardMapService, 'moveEntry').mockResolvedValue()
    const user = userEvent.setup()
    renderPanel()

    await user.click(await screen.findByRole('button', { name: /A1-2/ }))
    await user.click(screen.getByRole('button', { name: 'نقل إلى مكان آخر' }))
    await user.click(screen.getByLabelText('المكان الجديد'))
    // Its own slot is not offered, nor A2-2 while A3-1 is empty.
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['A3-1'])
    await user.click(screen.getByRole('option', { name: 'A3-1' }))
    await user.click(screen.getByRole('button', { name: 'تأكيد النقل' }))

    expect(move).toHaveBeenCalledWith(2, { yard_slot_id: 30, slot_level: 1, reason: undefined })
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('checks nothing in on a second level while a ground place is empty', async () => {
    const user = userEvent.setup()
    renderPanel(['yard-slots.index', 'yard-entries.store'])

    await user.click(await screen.findByRole('button', { name: /A2-2/ }))
    expect(screen.getByText(/املأ أولًا الأدوار الأقل/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'تسجيل دخول في هذا الموقع' })).not.toBeInTheDocument()
    await user.keyboard('{Escape}')

    await user.click(await screen.findByRole('button', { name: /A3-1/ }))
    expect(screen.getByRole('link', { name: 'تسجيل دخول في هذا الموقع' })).toBeInTheDocument()
  })

  it('does not move a container with another on top of it', async () => {
    const user = userEvent.setup()
    renderPanel()

    await user.click(await screen.findByRole('button', { name: /A1-1/ }))

    expect(screen.getByRole('button', { name: 'نقل إلى مكان آخر' })).toBeDisabled()
    expect(screen.getByText('A1-2')).toBeInTheDocument()
  })

  it('points out what the search finds, and opens it on Enter', async () => {
    // 99 is inside without a place.
    const search = vi.spyOn(yardMapService, 'search').mockResolvedValue([3, 99])
    const user = userEvent.setup()
    renderPanel()

    await user.type(await screen.findByRole('textbox', { name: 'البحث على الخريطة' }), 'النور')
    expect(await screen.findByText('أماكن مطابقة على الخريطة: 1')).toBeInTheDocument()
    expect(search).toHaveBeenCalledTimes(1)
    expect(search).toHaveBeenCalledWith(5, 'النور')
    expect(screen.getByText(/بلا مكان على الخريطة: 1/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /A2-1/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /A1-1/ })).not.toBeInTheDocument()

    await user.keyboard('{Enter}')
    expect(within(screen.getByRole('dialog')).getByText('MSCU3')).toBeInTheDocument()
  })

  it('finds a place by its name without asking, empty ones too', async () => {
    const search = vi.spyOn(yardMapService, 'search').mockResolvedValue([])
    const user = userEvent.setup()
    renderPanel()

    const box = await screen.findByRole('textbox', { name: 'البحث على الخريطة' })
    await user.type(box, 'a3')
    expect(await screen.findByText('أماكن مطابقة على الخريطة: 2')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /A3-1/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /A2-1/ })).not.toBeInTheDocument()
    expect(search).not.toHaveBeenCalled()

    await user.keyboard('{Escape}')
    expect(await screen.findByRole('button', { name: /A2-1/ })).toBeInTheDocument()
  })

  it('says when nothing matches', async () => {
    vi.spyOn(yardMapService, 'search').mockResolvedValue([])
    const user = userEvent.setup()
    renderPanel()

    await user.type(await screen.findByRole('textbox', { name: 'البحث على الخريطة' }), 'zzz')
    expect(await screen.findByText('لا يوجد على الخريطة ما يطابق بحثك')).toBeInTheDocument()
  })

  it('opens the exit page of a container, unless another is on top of it', async () => {
    const user = userEvent.setup()
    renderPanel(['yard-slots.index', 'yard-exits.store'])

    await user.click(await screen.findByRole('button', { name: /A1-2/ }))
    expect(screen.getByRole('link', { name: 'تسجيل خروج' }).getAttribute('href')).toMatch(/\/yards\/outbound\/2$/)
    await user.keyboard('{Escape}')

    await user.click(await screen.findByRole('button', { name: /A1-1/ }))
    expect(screen.getByRole('button', { name: 'تسجيل خروج' })).toBeDisabled()
  })

  it('does not offer an exit already recorded', async () => {
    const recorded = { ...entry(3, 'MSCU3'), exit_state: 'awaiting_payment' as const }
    vi.spyOn(yardMapService, 'map').mockResolvedValue({
      ...map, zones: [{ ...map.zones[0], slots: [slot(1, [entry(1, 'MSCU1')]), slot(2, [recorded])] }],
    })
    const user = userEvent.setup()
    renderPanel(['yard-slots.index', 'yard-exits.store'])

    await user.click(await screen.findByRole('button', { name: /A2-1/ }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'تسجيل خروج' })).not.toBeInTheDocument()
  })

  it('offers no changes to a user who may only look', async () => {
    const user = userEvent.setup()
    renderPanel(['yard-slots.index'])

    await user.click(await screen.findByRole('button', { name: /A2-1/ }))
    expect(screen.queryByRole('link', { name: 'تسجيل خروج' })).not.toBeInTheDocument()
    await user.keyboard('{Escape}')

    await user.click(await screen.findByRole('button', { name: /A3-1/ }))
    expect(screen.getByText('المكان فارغ.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'صيانة' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'إضافة منطقة', hidden: true })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'تعديل المنطقة', hidden: true })).not.toBeInTheDocument()
  })
})
