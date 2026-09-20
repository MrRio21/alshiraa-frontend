import { describe, expect, it } from 'vitest'
import {
  completedDispatchExpenses,
  emptyDispatchExpenseDraft,
  expenseAssignmentDetails,
  expenseCreatedByName,
  validateDispatchExpenses,
  buildDispatchExpenses,
} from './transportExpense.helpers'

describe('dispatch expense drafts', () => {
  it('ignores empty rows', () => {
    expect(validateDispatchExpenses([emptyDispatchExpenseDraft()])).toBeNull()
    expect(completedDispatchExpenses([emptyDispatchExpenseDraft()], 'SAR')).toEqual([])
  })

  it('rejects an unknown internal type', () => {
    expect(
      validateDispatchExpenses([{ key: '1', expense_type: 'cash', amount: '10', receipt: null }])
    ).toBe('اختر نوع مصروف صالح للنقل الداخلي')
  })

  it('builds a payload for a completed internal expense', () => {
    const rows = completedDispatchExpenses(
      [{ key: '1', expense_type: 'fuel', amount: '12.5', receipt: null }],
      'SAR'
    )
    expect(rows).toEqual([
      expect.objectContaining({
        expense_type: 'fuel',
        amount: 12.5,
        currency_code: 'SAR',
      }),
    ])
    expect(rows[0]?.expense_date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('turns an external supplier cost into a carrier_purchase expense', () => {
    expect(
      buildDispatchExpenses({
        executionType: 'external',
        drafts: [],
        supplierCost: '1500.5',
        currencyCode: 'SAR',
      })
    ).toEqual([
      expect.objectContaining({
        expense_type: 'carrier_purchase',
        amount: 1500.5,
        currency_code: 'SAR',
      }),
    ])
  })

  it('uses created_by_user then submitted_by_user for the creator name', () => {
    expect(
      expenseCreatedByName({
        created_by_user: { id: 2, name: 'سارة' },
        submitted_by_user: { id: 1, name: 'أحمد' },
      })
    ).toBe('سارة')
    expect(
      expenseCreatedByName({
        submitted_by_user: { id: 1, name: 'أحمد' },
      })
    ).toBe('أحمد')
  })

  it('summarizes trip assignment fields on a saved expense', () => {
    expect(
      expenseAssignmentDetails({
        transport_trip_id: 7,
        trip: { id: 7, trip_number: 'TRP-7' },
        vehicle_number: 'ABC 1234',
        driver_name: 'أحمد',
        transport_order_id: 12,
        shipment_id: 90,
        shipment_number: 'SH-90',
      })
    ).toEqual([
      { label: 'رقم اللوحة', value: 'ABC 1234' },
      { label: 'السائق', value: 'أحمد' },
      { label: 'رقم الرحلة', value: 'TRP-7' },
      { label: 'رقم أمر النقل', value: '12' },
      { label: 'رقم الشحنة', value: 'SH-90' },
    ])
  })
})
