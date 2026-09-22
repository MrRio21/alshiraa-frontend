import { describe, expect, it } from 'vitest'
import { pathForNotification } from './notificationNavigation'
import type { AppNotification } from '../types/notification.type'

function paymentNote(overrides: Partial<AppNotification> = {}): AppNotification {
  return {
    id: 'pay-1',
    event_type: 'payment_request_created',
    title_ar: 'طلب سداد جديد',
    title_en: 'Payment request',
    read_at: null,
    created_at: '2026-09-22T12:00:00Z',
    action: { type: 'payment_request', id: 44, shipment_id: 18 },
    ...overrides,
  }
}

describe('follow-up payment request navigation', () => {
  it('keeps accounts on the finance payment-request page', () => {
    expect(
      pathForNotification(paymentNote(), { canOpenPaymentRequests: true })
    ).toBe('/finance/payment-requests?request=44')
  })

  it('opens the follow-up workspace instead of accounts', () => {
    expect(pathForNotification(paymentNote(), { canOpenPaymentRequests: false })).toBe(
      '/shipments/my/follow-up/18'
    )
  })
})
