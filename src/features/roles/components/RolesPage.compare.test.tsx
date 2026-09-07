import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'

vi.mock('../hooks/useRoles', () => ({
  useRoles: () => ({
    data: { data: [{ id: 1, name: 'manager', permissions: [] }], meta: { total: 1 } },
    isLoading: false,
    error: null,
  }),
  useDeleteRole: () => ({ mutate: vi.fn() }),
}))

import { RolesPage } from './RolesPage'

function renderRoles() {
  return render(
    <MemoryRouter initialEntries={['/roles']}>
      <Routes>
        <Route path="/roles" element={<RolesPage />} />
      </Routes>
    </MemoryRouter>
  )
}

describe('RolesPage compare link', () => {
  beforeEach(() => {
    seedAuthUser({
      roles: ['manager'],
      permissions: ['roles.index', 'management-access-control.view'],
    })
  })

  it('links to role comparison for access-control viewers', () => {
    renderRoles()
    expect(screen.getByRole('link', { name: 'مقارنة الأدوار' })).toHaveAttribute(
      'href',
      '/management/access-control?tab=compare'
    )
  })

  it('hides the compare link without management-access-control.view', () => {
    seedAuthUser({
      roles: ['admin'],
      permissions: ['roles.index', 'roles.store'],
    })
    renderRoles()
    expect(screen.queryByRole('link', { name: 'مقارنة الأدوار' })).not.toBeInTheDocument()
  })
})
