import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import type { Todo } from '../types/todo.type'
import TasksPage from './TasksPage'

const overdueTodo: Todo = {
  id: 11,
  name: 'إنهاء شحنة 8001',
  description: 'متابعة التخليص',
  assigned_to: 4,
  assigned_to_user: { id: 4, name: 'المزين' },
  created_by: 1,
  due_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  shipment_id: null,
  status: 'pending',
  created_at: '2026-09-01T00:00:00.000Z',
  updated_at: '2026-09-01T00:00:00.000Z',
}

const myTodo: Todo = {
  id: 22,
  name: 'مهمتي فقط',
  assigned_to: 1,
  assigned_to_user: { id: 1, name: 'مستخدم الاختبار' },
  created_by: 1,
  due_at: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
  shipment_id: null,
  status: 'pending',
  created_at: '2026-09-01T00:00:00.000Z',
  updated_at: '2026-09-01T00:00:00.000Z',
}

function pageData(todos: Todo[]) {
  return {
    data: todos,
    meta: {
      current_page: 1,
      from: todos.length ? 1 : null,
      last_page: 1,
      per_page: 10,
      to: todos.length || null,
      total: todos.length,
    },
  }
}

vi.mock('../hooks/useTodos', () => ({
  useMyTodos: (_params: unknown, enabled = true) => ({
    data: enabled ? pageData([myTodo]) : undefined,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useTodos: (_params: unknown, enabled = true) => ({
    data: enabled ? pageData([overdueTodo]) : undefined,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useUpdateTodo: () => ({ mutate: vi.fn(), isPending: false, variables: undefined }),
  useDeleteTodo: () => ({ mutate: vi.fn(), isPending: false, variables: undefined }),
}))

vi.mock('./CreateTodoDialog', () => ({
  CreateTodoDialog: () => null,
}))

vi.mock('./TodoDetailDialog', () => ({
  TodoDetailDialog: () => null,
}))

vi.mock('@/features/shipments/components/shared/EmployeeUserSelect', () => ({
  EmployeeUserSelect: () => <div>employee-select</div>,
}))

describe('TasksPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows every task by default for a Developer', () => {
    seedAuthUser({ roles: ['developer'], permissions: [] })
    render(<TasksPage />)

    expect(screen.getByRole('heading', { name: 'كل المهام' })).toBeInTheDocument()
    expect(screen.getByText('إنهاء شحنة 8001')).toBeInTheDocument()
    expect(screen.queryByText('مهمتي فقط')).not.toBeInTheDocument()
    expect(screen.getByText('متأخر 3 أيام')).toBeInTheDocument()
    expect(screen.getByText(/مهمة متأخرة أكثر من يوم/)).toBeInTheDocument()
  })

  it('shows every task by default for a Super Admin', () => {
    seedAuthUser({ roles: ['super-admin'], permissions: [] })
    render(<TasksPage />)

    expect(screen.getByRole('heading', { name: 'كل المهام' })).toBeInTheDocument()
    expect(screen.getByText('إنهاء شحنة 8001')).toBeInTheDocument()
  })

  it('shows my tasks by default for a regular employee', () => {
    seedAuthUser({
      roles: ['employee'],
      permissions: ['todos.my', 'todos.index', 'todos.store'],
    })
    render(<TasksPage />)

    expect(screen.getByRole('heading', { name: 'مهامي' })).toBeInTheDocument()
    expect(screen.getByText('مهمتي فقط')).toBeInTheDocument()
    expect(screen.queryByText('إنهاء شحنة 8001')).not.toBeInTheDocument()
  })

  it('lets a Developer switch to my tasks', async () => {
    const user = userEvent.setup()
    seedAuthUser({ roles: ['developer'], permissions: [] })
    render(<TasksPage />)

    await user.click(screen.getByRole('button', { name: 'مهامي' }))
    expect(screen.getByRole('heading', { name: 'مهامي' })).toBeInTheDocument()
    expect(screen.getByText('مهمتي فقط')).toBeInTheDocument()
  })
})
