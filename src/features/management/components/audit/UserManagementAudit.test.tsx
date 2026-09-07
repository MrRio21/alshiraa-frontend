import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { MANAGEMENT_PERMISSIONS, roleSyncAuditLogFixture } from '../../test/fixtures'

const auditState = vi.hoisted(() => ({
  data: { items: [] as unknown[], pagination: { total: 0, per_page: 8, current_page: 1, last_page: 1, from: null, to: null } },
  isLoading: false,
  isError: false,
  error: null as unknown,
  refetch: vi.fn(),
}))

vi.mock('../../hooks/useManagementAuditLogs', () => ({
  useManagementAuditLogs: () => auditState,
}))

import { UserManagementAudit } from './UserManagementAudit'

describe('UserManagementAudit', () => {
  beforeEach(() => {
    auditState.data.items = [roleSyncAuditLogFixture]
    auditState.isLoading = false
    auditState.isError = false
  })

  it('shows compact user change history and preserves the user filter', () => {
    seedAuthUser({ roles: ['manager'], permissions: [...MANAGEMENT_PERMISSIONS] })
    render(
      <MemoryRouter>
        <UserManagementAudit userId={22} />
      </MemoryRouter>
    )
    expect(screen.getByText('تعديل أدوار المستخدم')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'عرض في سجل النشاط' })).toHaveAttribute(
      'href',
      '/management/audit?user_id=22'
    )
  })

  it('hides the section when the user lacks management-audit.view', () => {
    seedAuthUser({
      roles: ['admin'],
      permissions: ['users.show', 'users.index', 'user-roles.show'],
    })
    render(
      <MemoryRouter>
        <UserManagementAudit userId={22} />
      </MemoryRouter>
    )
    expect(screen.queryByText('تعديل أدوار المستخدم')).not.toBeInTheDocument()
    expect(screen.queryByText('عرض في سجل النشاط')).not.toBeInTheDocument()
  })
})
