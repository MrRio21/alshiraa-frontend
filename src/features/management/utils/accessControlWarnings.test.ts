import { describe, expect, it } from 'vitest'
import { getAccessWarningDescription, getUserAccessPath, getUserAuditPath } from './accessControlWarnings'

describe('access control warning copy', () => {
  it('uses assignment count for inactive users', () => {
    expect(
      getAccessWarningDescription({
        code: 'INACTIVE_USER_WITH_ASSIGNMENTS',
        severity: 'high',
        metadata: { assignment_count: 5 },
      })
    ).toMatch(/هذا الموظف غير نشط وما زالت لديه .* معاملات مسندة/)
  })

  it('keeps direct permissions informational', () => {
    expect(
      getAccessWarningDescription({
        code: 'DIRECT_PERMISSIONS_PRESENT',
        severity: 'info',
        metadata: { count: 3 },
      })
    ).toMatch(/الحساب لديه .* صلاحيات مباشرة/)
  })

  it('asks for review on multiple privileged roles without calling them invalid', () => {
    expect(
      getAccessWarningDescription({
        code: 'MULTIPLE_PRIVILEGED_ROLES',
        severity: 'medium',
        metadata: { roles: ['manager', 'admin'] },
      })
    ).toContain('يحتاج إلى مراجعة')
  })

  it('builds existing user access and audit routes', () => {
    expect(getUserAccessPath(22)).toBe('/management/access-control/users/22')
    expect(getUserAuditPath(22)).toBe('/management/audit?user_id=22')
  })
})
