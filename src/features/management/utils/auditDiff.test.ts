import { describe, expect, it } from 'vitest'
import { buildAuditDiff, formatAuditScalar, summarizeAuditChange } from './auditDiff'
import { REDACTED_VALUE_LABEL } from './auditLabels'

describe('audit diff', () => {
  it('renders scalar old and new values', () => {
    const { entries } = buildAuditDiff({
      action: 'USER_DEPARTMENT_CHANGED',
      old_values: { department_id: 3 },
      new_values: { department_id: 2 },
      metadata: {},
    })

    expect(entries).toEqual([
      expect.objectContaining({
        key: 'department_id',
        label: 'القسم',
        kind: 'scalar',
        oldValue: 3,
        newValue: 2,
      }),
    ])
    expect(summarizeAuditChange({
      action: 'USER_DEPARTMENT_CHANGED',
      old_values: { department_id: 3 },
      new_values: { department_id: 2 },
      metadata: {},
    })).toContain('القسم')
  })

  it('prefers added/removed/retained for role sync', () => {
    const { entries } = buildAuditDiff({
      action: 'USER_ROLE_SYNCED',
      old_values: {},
      new_values: {},
      metadata: { added: ['manager'], removed: ['operator'], retained: ['viewer'] },
    })

    expect(entries[0]).toMatchObject({
      kind: 'list',
      list: {
        added: ['manager'],
        removed: ['operator'],
        retained: ['viewer'],
      },
    })
  })

  it('builds a permission sync list from metadata', () => {
    const { entries } = buildAuditDiff({
      action: 'USER_PERMISSIONS_SYNCED',
      old_values: {},
      new_values: {},
      metadata: {
        added: ['users.index'],
        removed: ['users.show'],
        retained: ['shipments.show'],
      },
    })

    expect(entries[0]?.label).toBe('الصلاحيات')
    expect(entries[0]?.list?.added).toContain('users.index')
    expect(entries[0]?.list?.removed).toContain('users.show')
  })

  it('treats empty objects as no change', () => {
    const { entries } = buildAuditDiff({
      action: 'USER_UPDATED',
      old_values: {},
      new_values: {},
      metadata: {},
    })
    expect(entries).toEqual([])
  })

  it('formats null and boolean values', () => {
    expect(formatAuditScalar(null)).toBe('فارغ')
    expect(formatAuditScalar(true)).toBe('نعم')
    expect(formatAuditScalar(false)).toBe('لا')
    expect(formatAuditScalar(1, 'status')).toBe('نشط')
    expect(formatAuditScalar(1, 'storage_type')).toBe('مجاني')
    // The same moment, with its zone or without.
    expect(formatAuditScalar('2026-12-11 08:00:00', 'entered_at')).toBe(formatAuditScalar('2026-12-11T08:00:00Z', 'entered_at'))
  })

  it('redacts password actions with empty values', () => {
    const { entries, redacted } = buildAuditDiff({
      action: 'ADMIN_PASSWORD_CHANGED',
      old_values: {},
      new_values: {},
      metadata: {},
    })
    expect(redacted).toBe(true)
    expect(entries[0]?.kind).toBe('redacted')
    expect(
      summarizeAuditChange({
        action: 'ADMIN_PASSWORD_CHANGED',
        old_values: {},
        new_values: {},
        metadata: {},
      })
    ).toBe(REDACTED_VALUE_LABEL)
  })

  it('diffs nested small objects', () => {
    const { entries } = buildAuditDiff({
      action: 'FINANCE_SETTINGS_UPDATED',
      old_values: { tax: { rate: 15 } },
      new_values: { tax: { rate: 10 } },
      metadata: {},
    })
    expect(entries[0]?.kind).toBe('object')
    expect(entries[0]?.children?.[0]).toMatchObject({
      key: 'rate',
      oldValue: 15,
      newValue: 10,
    })
  })
})
