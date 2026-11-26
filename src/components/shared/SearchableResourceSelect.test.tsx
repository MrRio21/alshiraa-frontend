import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SearchableResourceSelect } from './SearchableResourceSelect'

const { optionsState } = vi.hoisted(() => ({
  optionsState: {
    data: [] as Array<{ id: number; name: string; code?: string }>,
    isLoading: false,
    error: null as unknown,
  },
}))

vi.mock('@/lib/resourceOptions', () => ({
  useResourceOptions: () => optionsState,
}))

function renderSelect(props: Partial<Parameters<typeof SearchableResourceSelect>[0]> = {}) {
  const onChange = vi.fn()
  render(
    <SearchableResourceSelect
      resourcePath="sub-clients"
      value={null}
      onChange={onChange}
      emptyLabel="— بدون عميل فرعي —"
      {...props}
    />,
  )
  return { onChange }
}

describe('SearchableResourceSelect', () => {
  beforeEach(() => {
    optionsState.data = [
      { id: 1, name: 'شركة ديسباتش جلوبال', code: '253' },
      { id: 2, name: 'مؤسسة الأمل للتجارة' },
      { id: 3, name: 'شركة راقي الجزيرة', code: '5' },
    ]
    optionsState.isLoading = false
    optionsState.error = null
  })

  it('filters by name (spelling-insensitive) and selects with a click', async () => {
    const user = userEvent.setup()
    const { onChange } = renderSelect()

    await user.click(screen.getByRole('button', { name: /بدون عميل فرعي/ }))
    await user.type(screen.getByRole('combobox'), 'موسسه')

    const options = screen.getAllByRole('option')
    expect(options).toHaveLength(1)
    await user.click(options[0])

    expect(onChange).toHaveBeenCalledWith(2)
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('finds a sub-client by code and picks it with the keyboard', async () => {
    const user = userEvent.setup()
    const { onChange } = renderSelect()

    await user.click(screen.getByRole('button', { name: /بدون عميل فرعي/ }))
    await user.type(screen.getByRole('combobox'), '253{Enter}')

    expect(onChange).toHaveBeenCalledWith(1)
  })

  it('moves with the arrow keys and closes on Escape without changing the value', async () => {
    const user = userEvent.setup()
    const { onChange } = renderSelect()

    await user.click(screen.getByRole('button', { name: /بدون عميل فرعي/ }))
    await user.keyboard('{ArrowDown}{ArrowDown}')
    expect(screen.getByRole('combobox')).toHaveAttribute(
      'aria-activedescendant',
      expect.stringMatching(/-2$/),
    )

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('shows the selected name and can clear it', async () => {
    const user = userEvent.setup()
    const { onChange } = renderSelect({ value: 3 })

    expect(screen.getByRole('button', { name: /شركة راقي الجزيرة/ })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'مسح الاختيار' }))

    expect(onChange).toHaveBeenCalledWith(null)
  })

  it('tells the user when nothing matches', async () => {
    const user = userEvent.setup()
    renderSelect()

    await user.click(screen.getByRole('button', { name: /بدون عميل فرعي/ }))
    await user.type(screen.getByRole('combobox'), 'غير موجود')

    expect(screen.getByText('لا توجد نتائج مطابقة')).toBeInTheDocument()
    expect(screen.queryAllByRole('option')).toHaveLength(0)
  })

  it('caps long lists and asks the user to narrow them', async () => {
    optionsState.data = Array.from({ length: 650 }, (_, i) => ({ id: i + 1, name: `عميل ${i + 1}` }))
    const user = userEvent.setup()
    renderSelect({ allowEmpty: false })

    await user.click(screen.getByRole('button'))

    expect(screen.getAllByRole('option')).toHaveLength(100)
    expect(screen.getByText(/650/)).toBeInTheDocument()
  })
})
