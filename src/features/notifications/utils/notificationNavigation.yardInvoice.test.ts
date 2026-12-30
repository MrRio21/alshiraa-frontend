import { expect, it } from 'vitest'
import { pathForNotification } from './notificationNavigation'
import type { AppNotification } from '../types/notification.type'

it('a reduced yard invoice opens its page', () => {
  const notification = { id: '1', event_type: 'yard_invoice_reduced', action: { type: 'yard_invoice', id: 5 } } as AppNotification

  expect(pathForNotification(notification)).toBe('/accounting/yard-invoices/5')
})
