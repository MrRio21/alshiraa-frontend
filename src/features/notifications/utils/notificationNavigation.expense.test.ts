import { describe, expect, it } from 'vitest'
import {
  financeTransportExpensePath,
  isTransportExpenseNotification,
  pathForNotification,
} from './notificationNavigation'
import type { AppNotification } from '../types/notification.type'

function expenseNote(overrides: Partial<AppNotification> = {}): AppNotification {
  return {
    id: 'n-1',
    event_type: 'expense_submitted',
    title_ar: 'تم تسجيل مصروف نقل',
    title_en: 'Transport expense recorded',
    read_at: null,
    created_at: '2026-09-19T12:00:00Z',
    action: { type: 'transport_expense', id: 9, trip_id: 7, order_id: 12 },
    meta: { trip_id: 7 },
    ...overrides,
  }
}

describe('transport expense notifications', () => {
  it('opens the finance ledger for accounts', () => {
    expect(isTransportExpenseNotification(expenseNote())).toBe(true)
    expect(
      pathForNotification(expenseNote(), { canOpenFinanceTransportExpenses: true })
    ).toBe(financeTransportExpensePath())
  })

  it('opens the trip for transport staff', () => {
    expect(
      pathForNotification(expenseNote(), { openTransportWork: true })
    ).toBe('/transport/trips/7')
  })
})
