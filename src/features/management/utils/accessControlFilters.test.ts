import { describe, expect, it } from 'vitest'
import {
  accessControlFiltersFromSearchParams,
  accessControlFiltersToApiParams,
  accessControlFiltersToSearchParams,
  parseCompareRoles,
} from './accessControlFilters'

describe('access control filters', () => {
  it('builds backend params from filter state', () => {
    const params = accessControlFiltersToApiParams(
      {
        search: 'أحمد',
        status: 'active',
        role: 'manager',
        department_id: '3',
        user_type: 'employee',
        has_direct_permissions: '1',
        privileged_only: '1',
        has_access_warnings: '1',
        tab: '',
        compare_roles: '',
        page: 2,
      },
      25
    )

    expect(params).toEqual({
      page: 2,
      per_page: 25,
      search: 'أحمد',
      status: 'active',
      role: 'manager',
      user_type: 'employee',
      department_id: 3,
      has_direct_permissions: true,
      privileged_only: true,
      has_access_warnings: true,
    })
  })

  it('round-trips URL search params including compare tab', () => {
    const url = new URLSearchParams(
      'status=inactive&role=entry&privileged_only=1&tab=compare&compare_roles=manager,admin&page=3'
    )
    const filters = accessControlFiltersFromSearchParams(url)
    expect(filters.status).toBe('inactive')
    expect(filters.role).toBe('entry')
    expect(filters.privileged_only).toBe('1')
    expect(filters.tab).toBe('compare')
    expect(parseCompareRoles(filters.compare_roles)).toEqual(['manager', 'admin'])

    const next = accessControlFiltersToSearchParams(filters)
    expect(next.get('tab')).toBe('compare')
    expect(next.get('compare_roles')).toBe('manager,admin')
    expect(next.get('page')).toBe('3')
  })

  it('does not invent a severity filter that the backend does not expose', () => {
    const params = accessControlFiltersToApiParams(
      accessControlFiltersFromSearchParams(new URLSearchParams('has_access_warnings=1'))
    )
    expect(params.has_access_warnings).toBe(true)
    expect(params).not.toHaveProperty('severity')
  })
})
