import { describe, expect, it } from 'vitest'
import {
  compactShipmentSummary,
  containerStateLines,
  deadlineUrgency,
  deadlineUrgencyLabel,
  earliestOpenReturnDeadline,
  invoicePaymentLabel,
  pendingRequestItems,
  requestHasPendingItems,
  requestStatusLabel,
  shipmentUrgencyReasons,
  workspaceRepresentativeName,
} from '../utils/presentation'
import { formatCalendarDate } from './dates'
import { extensionContainer, extensionRequest, workspaceShipment } from '../test/fixtures'

describe('container extension presentation', () => {
  it('shows overdue and last-3-days in natural Arabic', () => {
    expect(deadlineUrgency('2026-09-20', { today: '2026-09-21' })).toBe('overdue')
    expect(deadlineUrgencyLabel('2026-09-20', { today: '2026-09-21' })).toBe('متأخر')
    expect(deadlineUrgency('2026-09-21', { today: '2026-09-21' })).toBe('final_day')
    expect(deadlineUrgencyLabel('2026-09-21', { today: '2026-09-21' })).toBe('آخر يوم')
    expect(deadlineUrgency('2026-09-23', { today: '2026-09-21' })).toBe('due_soon')
    expect(deadlineUrgencyLabel('2026-09-23', { today: '2026-09-21' })).toBe('متبقي 2 أيام')
    expect(deadlineUrgency('2026-09-24', { today: '2026-09-21' })).toBe('due_soon')
  })

  it('formats nearest container deadline as a calendar date', () => {
    expect(formatCalendarDate('2026-10-10')).toBe('10 أكتوبر')
  })

  it('uses the earliest open container deadline on the shipment', () => {
    expect(
      earliestOpenReturnDeadline(workspaceShipment({ nearest_return_deadline: '2026-09-30' }), [
        extensionContainer({ return_due_date: '2026-10-10' }),
        extensionContainer({ id: 22, return_due_date: '2026-09-22' }),
        extensionContainer({ id: 23, return_due_date: '2026-09-18', empty_returned: true }),
      ])
    ).toBe('2026-09-22')
    expect(earliestOpenReturnDeadline(workspaceShipment({ nearest_return_deadline: '2026-09-30' }), [])).toBe(
      '2026-09-30'
    )
  })

  it('does not expose raw request enums', () => {
    expect(requestStatusLabel('new')).toBe('طلب جديد')
    expect(requestStatusLabel('requested')).toBe('تم طلب التمديد')
    expect(requestStatusLabel('confirmed')).toBe('تم تأكيد التمديد')
    expect(requestStatusLabel('resolved')).toBe('تمت المعالجة')
  })

  it('shows the assigned representative name', () => {
    expect(workspaceRepresentativeName(workspaceShipment())).toBe('خالد المندوب')
    expect(workspaceRepresentativeName(workspaceShipment({ assigned_representative: null }))).toBe(
      'غير مسند لمندوب'
    )
    expect(
      workspaceRepresentativeName(
        workspaceShipment({ assigned_representative: null, assigned_representative_id: 9 })
      )
    ).toBe('مسند لمندوب')
  })

  it('builds a compact shipment summary from backend counts', () => {
    expect(
      compactShipmentSummary(
        workspaceShipment({
          due_within_3_days_count: 2,
          overdue_containers_count: 1,
          requested_extension_requests_count: 1,
        })
      )
    ).toBe('2 خلال 3 أيام · 1 متأخرة · 1 بانتظار الوكيل')
  })

  it('keeps POD/transport completion distinct from empty return', () => {
    const openAfterDelivery = containerStateLines(
      extensionContainer({ empty_returned: false, current_status: 'with_customer' }),
      { transport: { latest_order_status: 'completed' } }
    )
    expect(openAfterDelivery.map((line) => line.label).join(' ')).toContain(
      'تم التسليم للعميل — رجوع الحاوية ما زال مفتوحًا'
    )
    expect(openAfterDelivery.map((line) => line.label).join(' ')).not.toContain('تم رجوع الحاوية')

    const returned = containerStateLines(
      extensionContainer({
        empty_returned: true,
        empty_returned_on: '2026-09-20',
        empty_returned_by: { id: 8, name: 'أحمد' },
      })
    )
    expect(returned[0]?.label).toBe('تم رجوع الحاوية')
    expect(returned.some((line) => line.tone === 'danger')).toBe(false)
  })

  it('does not treat a requested date as the approved deadline', () => {
    const lines = containerStateLines(
      extensionContainer({
        return_due_date: '2026-09-22',
        active_extension_request: { id: 31, status: 'new', requested_until: '2026-10-15' },
      }),
      { today: '2026-09-21' }
    )
    expect(lines.map((line) => line.label).join(' ')).toContain('موعد الرجوع: 22 سبتمبر')
    expect(lines.map((line) => line.label).join(' ')).not.toContain('موعد الرجوع: 15 أكتوبر')
  })

  it('falls back to return_due_at as the intended calendar date, not Saudi-shifted', () => {
    const lines = containerStateLines(
      extensionContainer({
        return_due_date: null,
        return_due_at: '2026-10-10T00:00:00Z',
      }),
      { today: '2026-10-09' }
    )
    expect(lines.map((line) => line.label).join(' ')).toContain('موعد الرجوع: 10 أكتوبر')
    expect(lines.map((line) => line.label).join(' ')).not.toContain('11 أكتوبر')
  })

  it('shows company vs client payment states without finance actions', () => {
    expect(
      invoicePaymentLabel({
        id: 1,
        payment_responsibility: 'company',
        payment_status: 'pending',
        payment_request: null,
      })
    ).toBe('بانتظار السداد')
    expect(
      invoicePaymentLabel({
        id: 2,
        payment_responsibility: 'company',
        payment_status: 'payment_requested',
        payment_request: { id: 9, status: 'pending' },
      })
    ).toBe('طلب السداد تم إنشاؤه')
    expect(
      invoicePaymentLabel({
        id: 3,
        payment_responsibility: 'company',
        payment_status: 'paid',
        payment_request: { id: 9, status: 'paid' },
      })
    ).toBe('تم السداد')
    expect(
      invoicePaymentLabel({
        id: 4,
        payment_responsibility: 'client',
        payment_status: 'pending',
      })
    ).toBe('السداد على العميل')
  })

  it('keeps a partially confirmed request pending for remaining containers', () => {
    const request = extensionRequest({
      status: 'requested',
      containers: [
        {
          id: 41,
          shipment_container_id: 21,
          container_number: 'MSCU-PENDING',
          item_status: 'pending',
          return_due_date: '2026-09-22',
        },
        {
          id: 42,
          shipment_container_id: 22,
          container_number: 'MSCU-CONFIRMED',
          item_status: 'confirmed',
          confirmed_until: '2026-10-15',
          confirmation_id: 71,
        },
      ],
    })
    expect(requestStatusLabel(request.status)).toBe('تم طلب التمديد')
    expect(requestHasPendingItems(request)).toBe(true)
    expect(pendingRequestItems(request).map((item) => item.container_number)).toEqual(['MSCU-PENDING'])
  })

  it('displays full confirmation as confirmed, not requested', () => {
    expect(requestStatusLabel('confirmed')).toBe('تم تأكيد التمديد')
    expect(
      requestHasPendingItems(
        extensionRequest({
          status: 'confirmed',
          containers: [
            {
              id: 41,
              shipment_container_id: 21,
              container_number: 'MSCU1234567',
              item_status: 'confirmed',
              confirmed_until: '2026-10-15',
              confirmation_id: 71,
            },
          ],
        })
      )
    ).toBe(false)
  })

  it('maps urgent shipment reasons from backend counts', () => {
    const reasons = shipmentUrgencyReasons(
      workspaceShipment({
        overdue_containers_count: 1,
        nearest_return_deadline: '2026-09-10',
        new_extension_requests_count: 1,
      }),
      '2026-09-21'
    )
    expect(reasons.map((reason) => reason.label)).toEqual(
      expect.arrayContaining(['متأخر', 'طلب تمديد ينتظر الإجراء'])
    )
  })
})
