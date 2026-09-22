import { describe, expect, it } from 'vitest'
import { makeAuthUser } from '@/test/authFixtures'
import {
  canOpenFinanceModule,
  followUpHomePath,
  isFollowUpDepartmentOnlyUser,
  isFollowUpSession,
} from './shipmentDepartmentSession'

const followUpDepartment = {
  id: 4,
  code: 'follow_up',
  name_ar: 'المتابعة',
  name_en: 'Follow-up',
  is_active: true,
}

describe('follow-up department session', () => {
  it('recognizes the seeded follow-up department', () => {
    const user = makeAuthUser({ department: followUpDepartment })
    expect(isFollowUpSession(user)).toBe(true)
    expect(isFollowUpDepartmentOnlyUser(user)).toBe(true)
    expect(canOpenFinanceModule(user)).toBe(false)
  })

  it('lets privileged roles keep the accounts module', () => {
    const user = makeAuthUser({
      roles: ['admin'],
      department: followUpDepartment,
    })
    expect(isFollowUpSession(user)).toBe(true)
    expect(isFollowUpDepartmentOnlyUser(user)).toBe(false)
    expect(canOpenFinanceModule(user)).toBe(true)
  })

  it('sends follow-up officers to their shipment queue', () => {
    expect(followUpHomePath((permission) => permission === 'shipments.index')).toBe('/shipments/my')
    expect(followUpHomePath(() => false)).toBe('/')
  })
})
