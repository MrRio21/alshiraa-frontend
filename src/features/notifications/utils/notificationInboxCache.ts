import type { PaginatedResponse } from '@/types/api.type'
import type { AppNotification } from '../types/notification.type'

export function upsertNotificationInPage(
  current: unknown,
  payload: AppNotification
): { next: unknown; existed: boolean; wasUnread: boolean } {
  if (!current || typeof current !== 'object' || !('data' in current)) {
    return { next: current, existed: false, wasUnread: false }
  }
  const page = current as PaginatedResponse<AppNotification>
  if (!Array.isArray(page.data)) {
    return { next: current, existed: false, wasUnread: false }
  }

  const existingIndex = page.data.findIndex((item) => item.id === payload.id)
  if (existingIndex >= 0) {
    const existing = page.data[existingIndex]
    const updated = { ...existing, ...payload, read_at: payload.read_at ?? existing.read_at }
    const rest = page.data.filter((_, index) => index !== existingIndex)
    return {
      next: {
        ...page,
        data: [updated, ...rest],
      },
      existed: true,
      wasUnread: existing.read_at == null,
    }
  }

  return {
    next: {
      ...page,
      data: [{ ...payload, read_at: payload.read_at ?? null }, ...page.data],
      meta: page.meta
        ? { ...page.meta, total: (page.meta.total ?? page.data.length) + 1 }
        : page.meta,
    },
    existed: false,
    wasUnread: false,
  }
}

export function notificationExistsInInbox(
  current: unknown,
  id: string
): { exists: boolean; unread: boolean } {
  if (!current || typeof current !== 'object' || !('data' in current)) {
    return { exists: false, unread: false }
  }
  const page = current as PaginatedResponse<AppNotification>
  if (!Array.isArray(page.data)) return { exists: false, unread: false }
  const existing = page.data.find((item) => item.id === id)
  return { exists: Boolean(existing), unread: Boolean(existing && existing.read_at == null) }
}
