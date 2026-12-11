import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuthStore } from '@/store/authStore'
import { seedAuthUser } from '@/test/authFixtures'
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
  beforeEach(() => {
    // A developer without employees.create-account sees only the privileged form.
    useAuthStore.setState({ user: null, isAuthenticated: false })
  })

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
      roles: ['super-admin'],
    })
    expect(createUser.mock.calls[0][0]).not.toHaveProperty('department_id')
  })

  it('creates a developer account when the developer type is chosen', async () => {
    createUser.mockClear()
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('radio', { name: /^مطوّر/ }))
    await user.type(screen.getByPlaceholderText('محمد أحمد'), 'مطوّر جديد')
    await user.type(screen.getByPlaceholderText('user@example.com'), 'new.dev@example.com')
    const passwordInputs = document.querySelectorAll<HTMLInputElement>('input[autocomplete="new-password"]')
    await user.type(passwordInputs[0], 'password1')
    await user.type(passwordInputs[1], 'password1')
    await user.click(screen.getByRole('button', { name: 'إنشاء مستخدم' }))

    expect(createUser.mock.calls[0][0]).toMatchObject({ roles: ['developer'] })
  })
})

const createAccount = vi.fn()

vi.mock('@/features/hr/hooks/useHr', () => ({
  useAccountCandidates: () => ({
    data: [{ id: 7, name: 'أحمد الموظف', employee_number: 'EMP-0007', phone: '0500000000' }],
    isLoading: false,
    isError: false,
  }),
  useCreateEmployeeAccount: () => ({ mutate: createAccount, isPending: false }),
}))

vi.mock('@/features/roles/hooks/useRoles', () => ({
  useRoles: () => ({ data: { data: [] }, isLoading: false }),
}))

describe('UserCreatePage employee account', () => {
  it('creates a login for an HR employee with employees.create-account', async () => {
    seedAuthUser({ roles: [], permissions: ['employees.create-account'] })
    const user = userEvent.setup()
    renderPage()

    // No super-admin / developer option without auth.register (dev-only).
    expect(screen.queryByRole('radio', { name: 'سوبر أدمن / مطوّر' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /اختر موظفاً ليس له حساب/ }))
    await user.click(screen.getByRole('option', { name: /أحمد الموظف/ }))
    await user.type(document.querySelector<HTMLInputElement>('input[type="email"]')!, 'ahmed@gls.test')
    const passwords = document.querySelectorAll<HTMLInputElement>('input[autocomplete="new-password"]')
    await user.type(passwords[0], 'Str0ng#Pass2026')
    await user.type(passwords[1], 'Str0ng#Pass2026')
    await user.click(screen.getByRole('button', { name: 'إنشاء الحساب' }))

    expect(createAccount).toHaveBeenCalledTimes(1)
    expect(createAccount.mock.calls[0][0]).toMatchObject({
      employeeId: 7,
      data: { email: 'ahmed@gls.test', password: 'Str0ng#Pass2026' },
    })
  })

  it('lets a developer switch to a super-admin / developer account', async () => {
    seedAuthUser({ roles: ['developer'], permissions: [] })
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('radio', { name: 'سوبر أدمن / مطوّر' }))
    expect(screen.getByRole('button', { name: 'إنشاء مستخدم' })).toBeInTheDocument()
  })
})
