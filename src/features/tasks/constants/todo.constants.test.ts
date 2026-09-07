import { describe, expect, it } from 'vitest'
import { makeAuthUser } from '@/test/authFixtures'
import {
  formatTodoOverdueLabel,
  getDefaultTodoScope,
  isSuperTodoViewer,
  isTodoOverdueMoreThanOneDay,
} from './todo.constants'

const NOW = Date.parse('2026-09-07T12:00:00.000Z')

describe('getDefaultTodoScope', () => {
  it('defaults Super Admin to all tasks when index is allowed', () => {
    expect(
      getDefaultTodoScope({
        canMy: true,
        canIndex: true,
        user: makeAuthUser({ roles: ['super-admin'] }),
      })
    ).toBe('all')
  })

  it('defaults Developer to all tasks when index is allowed', () => {
    expect(
      getDefaultTodoScope({
        canMy: true,
        canIndex: true,
        user: makeAuthUser({ roles: ['developer'] }),
      })
    ).toBe('all')
  })

  it('defaults a regular employee to my tasks', () => {
    expect(
      getDefaultTodoScope({
        canMy: true,
        canIndex: true,
        user: makeAuthUser({ roles: ['employee'] }),
      })
    ).toBe('my')
  })

  it('defaults admin to my tasks because it is not a super role', () => {
    expect(
      getDefaultTodoScope({
        canMy: true,
        canIndex: true,
        user: makeAuthUser({ roles: ['admin'] }),
      })
    ).toBe('my')
  })

  it('falls back to all when the user can only list system tasks', () => {
    expect(
      getDefaultTodoScope({
        canMy: false,
        canIndex: true,
        user: makeAuthUser({ roles: ['viewer'] }),
      })
    ).toBe('all')
  })
})

describe('isSuperTodoViewer', () => {
  it('treats developer and super-admin as super viewers', () => {
    expect(isSuperTodoViewer(makeAuthUser({ roles: ['developer'] }))).toBe(true)
    expect(isSuperTodoViewer(makeAuthUser({ roles: ['super-admin'] }))).toBe(true)
    expect(isSuperTodoViewer(makeAuthUser({ roles: ['admin'] }))).toBe(false)
  })
})

describe('isTodoOverdueMoreThanOneDay', () => {
  it('flags an open task more than 24 hours past due', () => {
    expect(
      isTodoOverdueMoreThanOneDay(
        { due_at: '2026-09-05T11:00:00.000Z', status: 'pending' },
        NOW
      )
    ).toBe(true)
  })

  it('does not flag a task that became due less than a day ago', () => {
    expect(
      isTodoOverdueMoreThanOneDay(
        { due_at: '2026-09-06T13:00:00.000Z', status: 'pending' },
        NOW
      )
    ).toBe(false)
  })

  it('ignores completed and cancelled tasks', () => {
    expect(
      isTodoOverdueMoreThanOneDay(
        { due_at: '2026-09-01T12:00:00.000Z', status: 'completed' },
        NOW
      )
    ).toBe(false)
    expect(
      isTodoOverdueMoreThanOneDay(
        { due_at: '2026-09-01T12:00:00.000Z', status: 'cancelled' },
        NOW
      )
    ).toBe(false)
  })

  it('returns a day-count label for overdue open tasks', () => {
    expect(
      formatTodoOverdueLabel({ due_at: '2026-09-05T11:00:00.000Z', status: 'pending' }, NOW)
    ).toBe('متأخر يومين')
    expect(
      formatTodoOverdueLabel({ due_at: '2026-09-06T11:00:00.000Z', status: 'pending' }, NOW)
    ).toBe('متأخر أكثر من يوم')
  })
})
