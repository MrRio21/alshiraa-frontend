import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { USER_PROTECTION_COPY } from '../utils/privilegedUserProtection'
import type { UserAccess } from '../types/user.types'
import { UserRolesTab } from './UserRolesTab'

const catalog = [
  { id: 1, name: 'viewer', permissions: [] },
  { id: 2, name: 'manager', permissions: [], is_management: true },
  { id: 3, name: 'admin', permissions: [], is_management: true },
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
      permissions: ['user-roles.sync-roles', 'user-roles.assign-management'],
    })
    render(<UserRolesTab userId={10} access={accessWith(['manager'])} />)
    const manager = checkbox('manager')
    expect(manager).toBeChecked()
    expect(manager).toBeEnabled()
  })

  it('keeps an existing admin selected and enabled', () => {
    seedAuthUser({ id: 10, roles: ['admin'], permissions: ['user-roles.sync-roles', 'user-roles.assign-management'] })
    render(<UserRolesTab userId={10} access={accessWith(['admin'])} />)
    const admin = checkbox('admin')
    expect(admin).toBeChecked()
    expect(admin).toBeEnabled()
  })

  it('keeps an existing super-admin checked but locked: only a developer grants or removes it', () => {
    seedAuthUser({ id: 10, roles: ['super-admin'], permissions: [] })
    render(<UserRolesTab userId={10} access={accessWith(['super-admin'])} />)
    const superAdmin = checkbox('super-admin')
    expect(superAdmin).toBeChecked()
    expect(superAdmin).toBeDisabled()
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

  it('does not let a non-developer select the developer role', () => {
    render(<UserRolesTab userId={10} access={accessWith(['viewer'])} />)
    expect(checkbox('developer')).toBeDisabled()
  })
})

describe('UserRolesTab other-user edit', () => {
  beforeEach(() => {
    seedAuthUser({
      id: 1,
      roles: ['admin'],
      permissions: ['user-roles.sync-roles', 'user-roles.show', 'user-roles.assign-management'],
    })
  })

  it('lets an authorized actor select manager and admin, but not super-admin / developer', async () => {
    const user = userEvent.setup()
    render(<UserRolesTab userId={99} access={accessWith(['viewer'])} />)

    expect(checkbox('manager')).toBeEnabled()
    expect(checkbox('admin')).toBeEnabled()
    expect(checkbox('super-admin')).toBeDisabled()
    expect(checkbox('developer')).toBeDisabled()
    expect(screen.getAllByText(USER_PROTECTION_COPY.privilegedRoleForbidden)).toHaveLength(2)

    await user.click(checkbox('manager'))
    await user.click(checkbox('admin'))

    expect(checkbox('manager')).toBeChecked()
    expect(checkbox('admin')).toBeChecked()
    expect(
      screen.queryByText(USER_PROTECTION_COPY.cannotSelfAssignPrivilegedRole)
    ).not.toBeInTheDocument()
  })

  it('lets a developer grant super-admin and developer', async () => {
    const user = userEvent.setup()
    seedAuthUser({ id: 1, roles: ['developer'], permissions: [] })
    render(<UserRolesTab userId={99} access={accessWith(['viewer'])} />)

    await user.click(checkbox('super-admin'))
    await user.click(checkbox('developer'))

    expect(checkbox('super-admin')).toBeChecked()
    expect(checkbox('developer')).toBeChecked()
  })

  it("keeps a developer account read-only for a super-admin", () => {
    seedAuthUser({ id: 1, roles: ['super-admin'], permissions: [] })
    render(<UserRolesTab userId={99} access={accessWith(['developer'])} />)

    expect(checkbox('viewer')).toBeDisabled()
    expect(checkbox('developer')).toBeDisabled()
  })
})

describe('UserRolesTab for a manager', () => {
  beforeEach(() => seedAuthUser({ id: 1, roles: ['manager'], permissions: ['user-roles.sync-roles', 'user-roles.show'] }))

  it('offers the roles below the manager only', () => {
    render(<UserRolesTab userId={99} access={accessWith([])} />)
    expect(checkbox('viewer')).toBeEnabled()
    for (const role of ['manager', 'admin', 'super-admin', 'developer']) expect(checkbox(role)).toBeDisabled()
  })

  it('keeps another manager read-only', () => {
    render(<UserRolesTab userId={99} access={accessWith(['manager'])} />)
    expect(checkbox('viewer')).toBeDisabled()
    expect(screen.getByText(USER_PROTECTION_COPY.managementUserLocked)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /حفظ الأدوار/ })).toBeDisabled()
  })
})
