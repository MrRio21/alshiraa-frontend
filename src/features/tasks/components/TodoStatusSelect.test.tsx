import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Todo } from '../types/todo.type'
import { TodoStatusSelect } from './TodoStatusSelect'

const completedTodo: Todo = {
  id: 1,
  name: 'مهمة مكتملة',
  assigned_to: 1,
  due_at: '2026-09-04T00:00:00.000Z',
  status: 'completed',
  created_at: '2026-09-01T00:00:00.000Z',
  updated_at: '2026-09-01T00:00:00.000Z',
}

describe('TodoStatusSelect', () => {
  it('keeps only the completed label green', () => {
    render(<TodoStatusSelect todo={completedTodo} onChange={vi.fn()} />)
    expect(screen.getByText('مكتملة')).toHaveClass('text-[#15803d]')
  })

  it('opens every option in a fixed portal outside overflow clipping', async () => {
    const user = userEvent.setup()
    render(
      <div style={{ overflow: 'hidden', height: 36, width: 160 }}>
        <TodoStatusSelect todo={completedTodo} onChange={vi.fn()} />
      </div>
    )

    await user.click(screen.getByRole('button', { name: 'حالة المهمة: مكتملة' }))

    const listbox = screen.getByRole('listbox')
    expect(listbox).toHaveAttribute('data-todo-status-menu', 'true')
    expect(document.body.contains(listbox)).toBe(true)
    expect(listbox.parentElement).toBe(document.body)
    expect(listbox.style.position).toBe('fixed')
    expect(screen.getByRole('option', { name: 'قيد الانتظار' })).toBeVisible()
    expect(screen.getByRole('option', { name: 'مكتملة' })).toBeVisible()
    expect(screen.getByRole('option', { name: 'ملغاة' })).toBeVisible()
  })

  it('changes status from the portaled menu', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<TodoStatusSelect todo={completedTodo} onChange={onChange} />)

    await user.click(screen.getByRole('button', { name: 'حالة المهمة: مكتملة' }))
    await user.click(screen.getByRole('option', { name: 'قيد الانتظار' }))

    expect(onChange).toHaveBeenCalledWith('pending')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })
})
