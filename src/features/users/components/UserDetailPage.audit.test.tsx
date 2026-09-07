import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'

const userFixture = {
  id: 22,
  name: 'Ahmed Mohamed',
  email: 'ahmed@example.com',
  status: 1,
  status_label: 'نشط',
  roles: [{ id: 1, name: 'viewer' }],
  permissions: [],
  department: { id: 2, code: 'entry', name_ar: 'الإدخال', name_en: 'Entry' },
  department_id: 2,
  profile_image_url: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
}

vi.mock('../hooks/useUsers', () => ({
  useUser: () => ({ data: userFixture, isLoading: false }),
  useUserRolesAndPermissions: () => ({ data: undefined, isLoading: false }),
  useDeleteUser: () => ({ mutate: vi.fn(), isPending: false }),
  useChangeUserStatus: () => ({ mutate: vi.fn(), isPending: false }),
}))

vi.mock('@/features/management/components/audit/UserManagementAudit', () => ({
  UserManagementAudit: () => <div>سجل المستخدم الإداري</div>,
}))

import { UserDetailPage } from './UserDetailPage'

function renderUser() {
  return render(
    <MemoryRouter initialEntries={['/users/22']}>
      <Routes>
        <Route path="/users/:id" element={<UserDetailPage />} />
      </Routes>
    </MemoryRouter>
  )
}

describe('UserDetailPage audit tab', () => {
  beforeEach(() => {
    seedAuthUser({
      roles: ['manager'],
      permissions: ['users.show', 'management-audit.view'],
    })
  })

  it('shows the audit tab when the viewer has management-audit.view', () => {
    renderUser()
    expect(screen.getByRole('tab', { name: 'سجل التغييرات' })).toBeInTheDocument()
  })

  it('hides the audit tab without management-audit.view', () => {
    seedAuthUser({
      roles: ['admin'],
      permissions: ['users.show', 'user-roles.show'],
    })
    renderUser()
    expect(screen.queryByRole('tab', { name: 'سجل التغييرات' })).not.toBeInTheDocument()
  })
})
