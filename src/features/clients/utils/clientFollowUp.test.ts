import { describe, expect, it } from 'vitest'
import {
  CLIENT_BULK_ASSIGN_FOLLOW_UP_PERMISSION,
  areAllVisibleClientsSelected,
  areSomeVisibleClientsSelected,
  formatClientFollowUpName,
  isCustomerServiceDepartment,
  mergeVisibleClientSelection,
  parseBulkAssignFollowUpUpdatedCount,
  toggleSelectedClientId,
} from './clientFollowUp'

describe('bulk follow-up permission', () => {
  it('uses the backend Spatie name', () => {
    expect(CLIENT_BULK_ASSIGN_FOLLOW_UP_PERMISSION).toBe('clients.bulk-assign-follow-up')
  })
})

describe('isCustomerServiceDepartment', () => {
  it('matches seeded follow-up and customer-service codes', () => {
    expect(isCustomerServiceDepartment({ code: 'follow_up', name_ar: '', name_en: '' })).toBe(true)
    expect(isCustomerServiceDepartment({ code: 'customer_service', name_ar: '', name_en: '' })).toBe(
      true
    )
    expect(isCustomerServiceDepartment({ code: 'customer-service', name_ar: '', name_en: '' })).toBe(
      true
    )
  })

  it('matches Arabic / English department names', () => {
    expect(isCustomerServiceDepartment({ code: 'ops', name_ar: 'خدمة العملاء', name_en: '' })).toBe(
      true
    )
    expect(
      isCustomerServiceDepartment({ code: 'ops', name_ar: '', name_en: 'Customer Service' })
    ).toBe(true)
  })

  it('rejects unrelated departments', () => {
    expect(isCustomerServiceDepartment({ code: 'operation', name_ar: 'التشغيل', name_en: 'Operation' })).toBe(
      false
    )
    expect(isCustomerServiceDepartment(null)).toBe(false)
  })
})

describe('formatClientFollowUpName', () => {
  it('uses the nested employee name', () => {
    expect(
      formatClientFollowUpName({
        default_follow_up_user_id: 5,
        default_follow_up_user: { name: 'سارة' },
      })
    ).toBe('سارة')
  })

  it('shows غير مسند when the follow-up is null', () => {
    expect(
      formatClientFollowUpName({
        default_follow_up_user_id: null,
        default_follow_up_user: null,
      })
    ).toBe('غير مسند')
  })

  it('falls back to the employee id when the relation is missing', () => {
    expect(formatClientFollowUpName({ default_follow_up_user_id: 9 })).toBe('#9')
  })
})

describe('parseBulkAssignFollowUpUpdatedCount', () => {
  it('reads updated_count from the backend payload', () => {
    expect(parseBulkAssignFollowUpUpdatedCount({ updated_count: 3 })).toBe(3)
    expect(parseBulkAssignFollowUpUpdatedCount({ updated: '2' })).toBe(2)
    expect(parseBulkAssignFollowUpUpdatedCount(4)).toBe(4)
  })

  it('returns null when the backend omits a count', () => {
    expect(parseBulkAssignFollowUpUpdatedCount({ message: 'ok' })).toBeNull()
    expect(parseBulkAssignFollowUpUpdatedCount(null)).toBeNull()
  })
})

describe('client list selection helpers', () => {
  it('toggles a single id without touching others', () => {
    expect(toggleSelectedClientId([1, 2], 3)).toEqual([1, 2, 3])
    expect(toggleSelectedClientId([1, 2, 3], 2)).toEqual([1, 3])
  })

  it('select-all only adds currently visible rows', () => {
    expect(mergeVisibleClientSelection([1], [4, 5], true)).toEqual([1, 4, 5])
  })

  it('deselect-all only removes currently visible rows', () => {
    expect(mergeVisibleClientSelection([1, 4, 5], [4, 5], false)).toEqual([1])
  })

  it('does not treat unseen pages as selected', () => {
    expect(areAllVisibleClientsSelected([1, 2], [3, 4])).toBe(false)
    expect(areSomeVisibleClientsSelected([1, 2], [2, 9])).toBe(true)
    expect(areAllVisibleClientsSelected([3, 4], [3, 4])).toBe(true)
  })
})
