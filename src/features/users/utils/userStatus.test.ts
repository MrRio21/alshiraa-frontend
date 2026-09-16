import { describe, expect, it } from 'vitest'
import {
  getUserAccountStatusLabel,
  isUserActive,
  normalizeUserStatus,
  toUserListStatusParam,
  userMatchesStatusFilter,
} from './userStatus'

describe('userStatus', () => {
  it('normalizes numeric, boolean, and string active values to 1', () => {
    expect(normalizeUserStatus(1)).toBe(1)
    expect(normalizeUserStatus('1')).toBe(1)
    expect(normalizeUserStatus(true)).toBe(1)
    expect(normalizeUserStatus('active')).toBe(1)
  })

  it('normalizes numeric, boolean, and string inactive values to 0', () => {
    expect(normalizeUserStatus(0)).toBe(0)
    expect(normalizeUserStatus('0')).toBe(0)
    expect(normalizeUserStatus(false)).toBe(0)
    expect(normalizeUserStatus('inactive')).toBe(0)
  })

  it('falls back to is_active when status is missing', () => {
    expect(normalizeUserStatus(undefined, true)).toBe(1)
    expect(normalizeUserStatus(undefined, false)).toBe(0)
  })

  it('treats unspecified status as active so the list is not marked inactive by default', () => {
    expect(normalizeUserStatus(undefined)).toBe(1)
    expect(isUserActive({})).toBe(true)
  })

  it('filters only users whose actual account status matches', () => {
    const active = { status: 1 }
    const inactive = { status: 0 }

    expect(userMatchesStatusFilter(active, 'all')).toBe(true)
    expect(userMatchesStatusFilter(inactive, 'all')).toBe(true)
    expect(userMatchesStatusFilter(active, 'active')).toBe(true)
    expect(userMatchesStatusFilter(inactive, 'active')).toBe(false)
    expect(userMatchesStatusFilter(active, 'inactive')).toBe(false)
    expect(userMatchesStatusFilter(inactive, 'inactive')).toBe(true)
  })

  it('omits the all-status token from the users list query', () => {
    expect(toUserListStatusParam('all')).toBeUndefined()
    expect(toUserListStatusParam('active')).toBe('active')
    expect(toUserListStatusParam('inactive')).toBe('inactive')
  })

  it('labels status from the normalized account flag, not a stale status_label', () => {
    expect(getUserAccountStatusLabel({ status: 1, status_label: 'غير نشط' })).toBe('نشط')
    expect(getUserAccountStatusLabel({ status: 0, status_label: 'نشط' })).toBe('غير نشط')
  })
})
