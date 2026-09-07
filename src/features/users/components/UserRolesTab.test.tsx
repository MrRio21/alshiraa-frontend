import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { USER_PROTECTION_COPY } from '../utils/privilegedUserProtection'
import type { UserAccess } from '../types/user.types'
import { UserRolesTab } from './UserRolesTab'

const catalog = [
  { id: 1, name: 'viewer', permissions: [] },
  { id: 2, name: 'manager', permissions: [] },
  { id: 3, name: 'admin', permissions: [] },
  { id: 4, name: 'super-admin', permissions: [] },
  { id: 5, name: 'developer', permissions: [] },
]

vi.mock('@/features/roles/hooks/useRoles', () => ({
  useRoles: () => ({
    data: { data: catalog },
    isLoading: false,
  }),
}))

vi.mock('../hooks/useUsers', () => ({
  useSyncUserRoles: () => ({
    mutate: vi.fn(),
    isPending: false,
  }),
}))

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return {
    ...actual,
    useNavigate: () => vi.fn(),
  }
})

function accessWith(roles: string[]): UserAccess {
  return {
    roles: roles.map((name, id) => ({ id, name })),
    directPermissions: [],
    effectivePermissions: [],
    hasDirectPermissionsField: false,
  }
}

function checkbox(name: string) {
  return screen.getByRole('checkbox', { name })
}

describe('UserRolesTab self-edit', () => {
  beforeEach(() => {
    seedAuthUser({
      id: 10,
      roles: ['viewer'],
      permissions: ['user-roles.sync-roles', 'user-roles.show'],
    })
  })

  it('does not let a normal user newly select manager', () => {
    render(<UserRolesTab userId={10} access={accessWith(['viewer'])} />)
    expect(checkbox('manager')).toBeDisabled()
    expect(screen.getAllByText(USER_PROTECTION_COPY.cannotSelfAssignPrivilegedRole).length).toBeGreaterThan(
      0
    )
  })

  it('does not let a normal user newly select admin', () => {
    render(<UserRolesTab userId={10} access={accessWith(['viewer'])} />)
    expect(checkbox('admin')).toBeDisabled()
  })

  it('does not let a normal user newly select super-admin', () => {
    render(<UserRolesTab userId={10} access={accessWith(['viewer'])} />)
    expect(checkbox('super-admin')).toBeDisabled()
  })

  it('keeps an existing manager selected and enabled', () => {
    seedAuthUser({
      id: 10,
      roles: ['manager'],
      permissions: ['user-roles.sync-roles'],
    })
    render(<UserRolesTab userId={10} access={accessWith(['manager'])} />)
    const manager = checkbox('manager')
    expect(manager).toBeChecked()
    expect(manager).toBeEnabled()
  })

  it('keeps an existing admin selected and enabled', () => {
    seedAuthUser({ id: 10, roles: ['admin'], permissions: ['user-roles.sync-roles'] })
    render(<UserRolesTab userId={10} access={accessWith(['admin'])} />)
    const admin = checkbox('admin')
    expect(admin).toBeChecked()
    expect(admin).toBeEnabled()
  })

  it('keeps an existing super-admin selected and enabled', () => {
    seedAuthUser({ id: 10, roles: ['super-admin'], permissions: [] })
    render(<UserRolesTab userId={10} access={accessWith(['super-admin'])} />)
    const superAdmin = checkbox('super-admin')
    expect(superAdmin).toBeChecked()
    expect(superAdmin).toBeEnabled()
  })

  it('lets an existing privileged role stay selected while adding a normal role', async () => {
    const user = userEvent.setup()
    seedAuthUser({ id: 10, roles: ['manager'], permissions: ['user-roles.sync-roles'] })
    render(<UserRolesTab userId={10} access={accessWith(['manager'])} />)
    await user.click(checkbox('viewer'))
    expect(checkbox('manager')).toBeChecked()
    expect(checkbox('viewer')).toBeChecked()
    expect(checkbox('admin')).toBeDisabled()
    expect(checkbox('super-admin')).toBeDisabled()
  })

  it('does not block newly selecting developer on the current account', () => {
    render(<UserRolesTab userId={10} access={accessWith(['viewer'])} />)
    expect(checkbox('developer')).toBeEnabled()
  })
})

describe('UserRolesTab other-user edit', () => {
  beforeEach(() => {
    seedAuthUser({
      id: 1,
      roles: ['admin'],
      permissions: ['user-roles.sync-roles', 'user-roles.show'],
    })
  })

  it('lets an authorized actor still select manager, admin, and super-admin', async () => {
    const user = userEvent.setup()
    render(<UserRolesTab userId={99} access={accessWith(['viewer'])} />)

    expect(checkbox('manager')).toBeEnabled()
    expect(checkbox('admin')).toBeEnabled()
    expect(checkbox('super-admin')).toBeEnabled()

    await user.click(checkbox('manager'))
    await user.click(checkbox('admin'))
    await user.click(checkbox('super-admin'))

    expect(checkbox('manager')).toBeChecked()
    expect(checkbox('admin')).toBeChecked()
    expect(checkbox('super-admin')).toBeChecked()
    expect(
      screen.queryByText(USER_PROTECTION_COPY.cannotSelfAssignPrivilegedRole)
    ).not.toBeInTheDocument()
  })
})
