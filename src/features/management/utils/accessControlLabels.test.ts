import { describe, expect, it } from 'vitest'
import { ACCESS_WARNING_CODES } from '../types/accessControl.type'
import {
  ACCESS_WARNING_LABELS,
  formatPermissionSources,
  getAccessWarningLabel,
  getDepartmentDisplay,
  getReviewTone,
  getRoleLabel,
  isInformationalSeverity,
  isInterventionSeverity,
} from './accessControlLabels'

describe('access control labels', () => {
  it('maps every backend warning code to Arabic', () => {
    for (const code of ACCESS_WARNING_CODES) {
      expect(ACCESS_WARNING_LABELS[code]).toBeTruthy()
      expect(ACCESS_WARNING_LABELS[code]).not.toBe(code)
    }
  })

  it('keeps informational direct permissions out of danger language', () => {
    expect(getAccessWarningLabel('DIRECT_PERMISSIONS_PRESENT')).toBe(
      'لديه صلاحيات مباشرة خارج الأدوار'
    )
    expect(isInformationalSeverity('info')).toBe(true)
    expect(isInterventionSeverity('info')).toBe(false)
    expect(getReviewTone([{ code: 'DIRECT_PERMISSIONS_PRESENT', severity: 'info', metadata: {} }])).toBe(
      'info'
    )
  })

  it('treats high and medium as review intervention', () => {
    expect(isInterventionSeverity('high')).toBe(true)
    expect(isInterventionSeverity('medium')).toBe(true)
    expect(getReviewTone([{ code: 'USER_WITHOUT_ROLE', severity: 'medium', metadata: {} }])).toBe(
      'review'
    )
    expect(
      getReviewTone([{ code: 'INACTIVE_USER_WITH_ASSIGNMENTS', severity: 'high', metadata: {} }])
    ).toBe('problem')
  })

  it('does not invent a missing department for system accounts', () => {
    expect(
      getDepartmentDisplay(null, { isSystemAccount: true, hasMissingDepartmentWarning: false })
    ).toBe('حساب نظام')
    expect(
      getDepartmentDisplay(null, { isSystemAccount: false, hasMissingDepartmentWarning: false })
    ).toBe('—')
  })

  it('formats permission sources in Arabic', () => {
    expect(
      formatPermissionSources([
        { type: 'role', name: 'manager' },
        { type: 'direct' },
      ])
    ).toBe('مدير + صلاحية مباشرة')
    expect(getRoleLabel('customer-service')).toBe('خدمة العملاء')
    expect(getRoleLabel('super-admin')).toBe('مدير النظام الأعلى')
  })
})
