import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { yardEntryService } from '@/features/yard-entries/api/yardEntryService'
import { YardSearch } from './YardSearch'

const entry = (id: number, data: object) => ({
  id, entry_number: `E-${id}`, yard_id: 5, entered_at: '2026-12-01T08:00:00Z', client: { id: 1, name_ar: 'شركة النور' }, ...data,
})

function renderSearch(items: object[], total = items.length) {
  const getAll = vi.spyOn(yardEntryService, 'getAll').mockResolvedValue({
    data: items, meta: { total, current_page: 1, last_page: 1, per_page: 8 },
  } as never)
  const onShowOnMap = vi.fn()
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter><YardSearch yardId={5} onShowOnMap={onShowOnMap} /></MemoryRouter>
    </QueryClientProvider>,
  )
  return { getAll, onShowOnMap }
}

describe('the overview search', () => {
  beforeEach(() => void vi.restoreAllMocks())

  it('finds entries of this yard and shows the ones inside on the map', async () => {
    const { getAll, onShowOnMap } = renderSearch([
      entry(1, { status: 'active', container_number: 'MSCU1', place_label: 'A2-1' }),
      entry(2, { status: 'exited', container_number: 'MSCU2', place_label: 'A3-1' }),
    ], 20)
    const user = userEvent.setup()
    await user.type(screen.getByRole('textbox', { name: 'البحث في الساحة' }), 'MSCU')

    expect(await screen.findByRole('link', { name: /MSCU1/ })).toBeInTheDocument()
    expect(getAll).toHaveBeenCalledTimes(1)
    expect(getAll).toHaveBeenCalledWith({ yard_id: 5, search: 'MSCU', per_page: 8 })
    expect(screen.getByRole('link', { name: 'عرض كل النتائج' }).getAttribute('href')).toContain('/yard-entries?tab=all&search=MSCU')
    expect(screen.queryByRole('button', { name: /A3-1/ })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /A2-1/ }))
    expect(onShowOnMap).toHaveBeenCalledWith('A2-1')
  })

  it('waits for two characters and says when nothing is found', async () => {
    const { getAll } = renderSearch([])
    const user = userEvent.setup()
    const box = screen.getByRole('textbox', { name: 'البحث في الساحة' })
    await user.type(box, 'z')
    await new Promise((resolve) => setTimeout(resolve, 400))
    expect(getAll).not.toHaveBeenCalled()

    await user.type(box, 'z')
    expect(await screen.findByText(/لا توجد نتائج لـ «zz»/)).toBeInTheDocument()
  })
})
