import { describe, expect, it } from 'vitest'
import { isFollowUpCustomerServiceStageLocked } from './useFollowUpMutations'
import { resolveRepresentativeReturnDate } from '../utils/followUpWorkspace'

describe('container return date save', () => {
  it('detects the follow-up stage lock so the representative can fall back', () => {
    expect(
      isFollowUpCustomerServiceStageLocked(
        new Error('هذا الإجراء متاح فقط أثناء مرحلة خدمة العملاء.')
      )
    ).toBe(true)
    expect(isFollowUpCustomerServiceStageLocked(new Error('network'))).toBe(false)
  })

  it('reads the extension due date from containers when the delivery order has none', () => {
    expect(
      resolveRepresentativeReturnDate({
        deliveryOrderDate: null,
        shipmentDate: null,
        containers: [{ return_due_date: '2026-10-16' }],
      })
    ).toBe('2026-10-16')
  })
})
