import { describe, expect, it } from 'vitest'
import { getAuditActorLabel } from './auditActor'

describe('audit actor presentation', () => {
  it('shows actor name and id', () => {
    expect(getAuditActorLabel({ id: 5, name: 'مدير النظام' })).toEqual({
      name: 'مدير النظام',
      secondary: '#5',
      isSystem: false,
    })
  })

  it('does not display null for system sources', () => {
    expect(getAuditActorLabel(null, { source: 'console' }).name).toBe('عملية نظام')
    expect(getAuditActorLabel(null, { source: 'password_reset' }).name).toBe('عملية نظام')
    expect(getAuditActorLabel(null, { source: 'seeder' }).name).toBe('النظام')
    expect(getAuditActorLabel(null, {}).name).toBe('النظام')
  })
})
