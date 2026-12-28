import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'

const userFixture: Record<string, unknown> = {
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
        <Route path="/management/access-control/users/:id" element={<div>وصول المستخدم</div>} />
      </Routes>
    </MemoryRouter>
  )
}

describe('UserDetailPage access link', () => {
  beforeEach(() => {
    seedAuthUser({
      roles: ['manager'],
      permissions: ['users.show', 'management-access-control-user.view'],
    })
  })

  it('links to View Access when the viewer has the user-access permission', () => {
    renderUser()
    expect(screen.getByRole('link', { name: 'عرض صلاحيات المستخدم' })).toHaveAttribute(
      'href',
      '/management/access-control/users/22'
    )
  })

  it('hides the access link without management-access-control-user.view', () => {
    seedAuthUser({
      roles: ['admin'],
      permissions: ['users.show', 'user-roles.show'],
    })
    renderUser()
    expect(screen.queryByRole('link', { name: 'عرض صلاحيات المستخدم' })).not.toBeInTheDocument()
  })

  it('shows no edit controls for an account the viewer may not change', () => {
    seedAuthUser({ roles: ['manager'], permissions: ['users.show', 'users.update', 'users.change-status', 'users.destroy'] })
    const { unmount } = renderUser()
    expect(screen.getByRole('button', { name: 'تعديل' })).toBeInTheDocument()
    unmount()

    userFixture.is_locked = true
    renderUser()
    expect(screen.queryByRole('button', { name: 'تعديل' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'إيقاف الحساب' })).not.toBeInTheDocument()
    delete userFixture.is_locked
  })
})
