import { describe, expect, it } from 'vitest'
import { fiveRoleCompareFixture, twoRoleCompareFixture } from '../test/accessControlFixtures'
import {
  filterComparePermissions,
  groupComparePermissions,
  isCompareDifference,
} from './accessControlCompare'

describe('access control role compare helpers', () => {
  it('keeps two-role common and only sets from the backend payload', () => {
    expect(twoRoleCompareFixture.comparison?.both).toEqual(['users.index'])
    expect(twoRoleCompareFixture.comparison?.only.manager).toEqual([
      'management-access-control.view',
    ])
    expect(twoRoleCompareFixture.comparison?.only.admin).toEqual(['users.destroy'])
  })

  it('groups a 3-5 role matrix by permission resource', () => {
    const groups = groupComparePermissions(fiveRoleCompareFixture.permissions)
    expect(groups.map((group) => group.resource).sort()).toEqual(['shipments', 'users'])
  })

  it('filters by search, group, and differences-only', () => {
    const differences = filterComparePermissions(fiveRoleCompareFixture.permissions, {
      differencesOnly: true,
      roleCount: 3,
    })
    expect(differences.map((row) => row.permission)).toEqual(['users.destroy'])
    expect(isCompareDifference(fiveRoleCompareFixture.permissions[0], 3)).toBe(false)

    const usersOnly = filterComparePermissions(fiveRoleCompareFixture.permissions, {
      group: 'users',
      roleCount: 3,
    })
    expect(usersOnly.every((row) => row.permission.startsWith('users.'))).toBe(true)

    const searched = filterComparePermissions(fiveRoleCompareFixture.permissions, {
      search: 'حذف',
      roleCount: 3,
    })
    expect(searched.map((row) => row.permission)).toEqual(['users.destroy'])
    const slugSearch = filterComparePermissions(fiveRoleCompareFixture.permissions, {
      search: 'destroy',
      roleCount: 3,
    })
    expect(slugSearch.map((row) => row.permission)).toEqual(['users.destroy'])
  })
})
