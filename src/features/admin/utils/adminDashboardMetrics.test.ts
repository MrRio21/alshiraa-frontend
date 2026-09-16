import { describe, expect, it } from 'vitest'
import type { User } from '@/features/users/types/user.types'
import {
  countActiveEmployees,
  countInactiveEmployees,
} from './adminDashboardMetrics'

function makeEmployee(overrides: Partial<User> = {}): User {
  return {
    id: 1,
    name: 'موظف',
    email: 'user@example.com',
    status: 1,
    status_label: 'نشط',
    roles: [],
    permissions: [],
    department_id: null,
    department: null,
    profile_image_url: null,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  }
}

describe('adminDashboardMetrics status counts', () => {
  it('counts inactive employees from actual account status, not the full list', () => {
    const employees = [
      makeEmployee({ id: 1, status: 1 }),
      makeEmployee({ id: 2, status: 1 }),
      makeEmployee({ id: 3, status: 0, status_label: 'غير نشط' }),
    ]

    expect(countActiveEmployees(employees)).toBe(2)
    expect(countInactiveEmployees(employees)).toBe(1)
  })

  it('does not treat missing status as inactive', () => {
    const employees = [makeEmployee({ id: 1, status: undefined as unknown as 0 })]

    expect(countActiveEmployees(employees)).toBe(1)
    expect(countInactiveEmployees(employees)).toBe(0)
  })
})
