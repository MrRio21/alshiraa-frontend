import { describe, expect, it } from 'vitest'
import { pathForNotification } from '../utils/notificationNavigation'
import { upsertNotificationInPage } from './notificationInboxCache'
import type { AppNotification } from '../types/notification.type'

function note(overrides: Partial<AppNotification> = {}): AppNotification {
  return {
    id: 'ext-1',
    event_type: 'container_return_deadline_overdue',
    title_ar: 'تجاوز موعد رجوع الحاوية',
    title_en: 'Overdue',
    body_ar: 'الحاوية MSCU1234567 متأخرة',
    read_at: null,
    created_at: '2026-09-21T10:00:00Z',
    action: { type: 'container_extensions', id: 11, shipment_id: 11, container_id: 21 },
    meta: { shipment_id: 11, route: 'container-extensions.shipment' },
    ...overrides,
  }
}

describe('container extension notification navigation', () => {
  it('opens the extension shipment page from inbox metadata', () => {
    expect(pathForNotification(note())).toBe(
      '/container-extensions/shipments/11?container=21'
    )
    expect(
      pathForNotification(
        note({
          event_type: 'container_extension_request_created',
          action: { type: 'container_extensions', shipment_id: 11, extension_request_id: 31 },
        })
      )
    ).toBe('/container-extensions/shipments/11?request=31')
  })

  it('does not send the employee to follow-up for container extension events', () => {
    expect(pathForNotification(note())).not.toContain('/shipments/my/')
  })
})

describe('refreshed unread reminder inbox', () => {
  it('updates the existing row instead of duplicating it', () => {
    const first = {
      data: [note({ body_ar: 'تذكير أول', created_at: '2026-09-21T08:00:00Z' })],
      meta: { current_page: 1, from: 1, last_page: 1, per_page: 15, to: 1, total: 1 },
    }
    const refreshed = note({
      body_ar: 'تذكير محدّث',
      created_at: '2026-09-21T12:00:00Z',
      severity: 3,
    })
    const result = upsertNotificationInPage(first, refreshed)
    expect(result.existed).toBe(true)
    expect(result.wasUnread).toBe(true)
    const page = result.next as { data: AppNotification[]; meta: { total: number } }
    expect(page.data).toHaveLength(1)
    expect(page.data[0]?.body_ar).toBe('تذكير محدّث')
    expect(page.data[0]?.created_at).toBe('2026-09-21T12:00:00Z')
    expect(page.meta.total).toBe(1)
  })
})
