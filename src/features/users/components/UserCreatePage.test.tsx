import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { UserCreatePage } from './UserCreatePage'

const createUser = vi.fn()

vi.mock('../hooks/useUsers', () => ({
  useCreateUser: () => ({
    mutate: createUser,
    isPending: false,
  }),
}))

vi.mock('@/lib/resourceOptions', () => ({
  useResourceOptions: () => ({
    data: [{ id: 2, name: 'الإدخال' }],
    isLoading: false,
    error: null,
  }),
}))

vi.mock('@/features/departments/hooks/useDepartments', () => ({
  useDepartments: () => ({
    data: {
      data: [
        {
          id: 2,
          code: 'entry',
          name_ar: 'الإدخال',
          name_en: 'Entry',
          is_active: true,
        },
      ],
    },
    isLoading: false,
  }),
}))

function renderPage() {
  return render(
    <MemoryRouter>
      <UserCreatePage />
    </MemoryRouter>
  )
}

describe('UserCreatePage optional department', () => {
  it('lets an employee be created without a department', async () => {
    const user = userEvent.setup()
    renderPage()

    expect(screen.getByText('القسم')).toBeInTheDocument()
    expect(screen.queryByText('القسم مطلوب')).not.toBeInTheDocument()
    expect(screen.getByRole('combobox')).toHaveDisplayValue('بدون قسم')

    await user.type(screen.getByPlaceholderText('محمد أحمد'), 'مدير بدون قسم')
    await user.type(screen.getByPlaceholderText('user@example.com'), 'manager.no.dept@example.com')
    const passwordInputs = document.querySelectorAll<HTMLInputElement>('input[autocomplete="new-password"]')
    await user.type(passwordInputs[0], 'password1')
    await user.type(passwordInputs[1], 'password1')
    await user.click(screen.getByRole('button', { name: 'إنشاء مستخدم' }))

    expect(screen.queryByText('القسم مطلوب')).not.toBeInTheDocument()
    expect(createUser).toHaveBeenCalledTimes(1)
    expect(createUser.mock.calls[0][0]).toMatchObject({
      name: 'مدير بدون قسم',
      email: 'manager.no.dept@example.com',
      user_type: 'employee',
    })
    expect(createUser.mock.calls[0][0]).not.toHaveProperty('department_id')
  })
})
