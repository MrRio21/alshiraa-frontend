import type { ComponentType } from 'react'
import {
  AlertTriangle,
  Banknote,
  Bell,
  CircleCheck,
  ClipboardList,
  Container,
  FileText,
  PackageCheck,
  Truck,
  XCircle,
} from 'lucide-react'
import { EVENT_TYPE_LABELS, getEventTypeLabel } from '@/lib/eventLabels'
import { formatBusinessDate } from '@/lib/businessTime'
import { getDateLocale } from '@/i18n/locale'
import { t } from '@/i18n/t'
import type { AppNotification } from '../types/notification.type'

/**
 * Shared presentation helpers for notifications — used by the header bell
 * dropdown, the full notifications page, and the realtime toast so all three
 * surfaces read the same event consistently (same title, icon, and tone).
 */

export function notificationTitle(
  notification: Pick<AppNotification, 'event_type' | 'title_ar'>
): string {
  if (t(EVENT_TYPE_LABELS[notification.event_type])) {
    return t(EVENT_TYPE_LABELS[notification.event_type])
  }
  const title = notification.title_ar?.trim()
  if (title && title !== notification.event_type) return title
  return getEventTypeLabel(notification.event_type)
}

export function notificationBody(
  notification: Pick<AppNotification, 'body_ar' | 'transaction_number'>,
  options?: { fallbackToTransaction?: boolean }
): string | null {
  const body = notification.body_ar?.trim()
  if (body) return body
  if (options?.fallbackToTransaction && notification.transaction_number) {
    return notification.transaction_number
  }
  return null
}

export type NotificationTone = 'urgent' | 'success' | 'info'

const URGENT_EVENT_TYPES = new Set([
  'payment_request_created',
  'shipment_override_used',
  'shipment_representative_work_available',
  'container_return_deadline_final_day',
  'container_return_deadline_overdue',
  'container_extension_request_stale',
  'container_extension_awaiting_confirmation',
  'container_extension_invoice_payment_pending',
])

function isCancelledEvent(eventType: string): boolean {
  return eventType.includes('cancelled')
}

function isPositiveEvent(eventType: string): boolean {
  return (
    eventType.includes('paid') ||
    eventType.includes('completed') ||
    eventType.includes('delivered') ||
    eventType.includes('finalized') ||
    eventType.includes('collected')
  )
}

/** Classifies an event so the UI can highlight what truly needs attention. */
export function notificationTone(
  eventType: string,
  severity?: number | string | null
): NotificationTone {
  const numericSeverity = typeof severity === 'number' ? severity : Number(severity)
  if (Number.isFinite(numericSeverity) && numericSeverity >= 2) return 'urgent'
  if (isCancelledEvent(eventType) || URGENT_EVENT_TYPES.has(eventType)) return 'urgent'
  if (isPositiveEvent(eventType)) return 'success'
  return 'info'
}

interface ToneStyle {
  iconBg: string
  iconText: string
  border: string
  dot: string
}

const TONE_STYLES: Record<NotificationTone, ToneStyle> = {
  urgent: {
    iconBg: 'bg-amber-100',
    iconText: 'text-amber-700',
    border: 'border-amber-400',
    dot: 'bg-amber-500',
  },
  success: {
    iconBg: 'bg-emerald-100',
    iconText: 'text-emerald-700',
    border: 'border-emerald-400',
    dot: 'bg-emerald-500',
  },
  info: {
    iconBg: 'bg-sky-100',
    iconText: 'text-sky-700',
    border: 'border-sky-400',
    dot: 'bg-sky-500',
  },
}

export function notificationToneStyles(tone: NotificationTone): ToneStyle {
  return TONE_STYLES[tone]
}

/** Icon representing the notification's domain (transport, payment, docs, …). */
export function notificationIcon(eventType: string): ComponentType<{ className?: string }> {
  if (eventType.startsWith('payment_request') || eventType === 'charge_paid' || eventType === 'expense_submitted') return Banknote
  if (eventType.startsWith('transport_')) return Truck
  if (eventType.startsWith('document_')) return FileText
  if (eventType === 'todo_assigned') return ClipboardList
  if (eventType.startsWith('container_')) return Container
  if (isCancelledEvent(eventType)) return XCircle
  if (eventType.includes('override')) return AlertTriangle
  if (isPositiveEvent(eventType)) return CircleCheck
  if (eventType.startsWith('shipment_')) return PackageCheck
  return Bell
}

/** Compact "منذ 5 دقائق" style relative time, falling back to a full date after a week. */
export function formatNotificationRelativeTime(
  value: string | null | undefined,
  nowMs: number = Date.now()
): string {
  if (!value) return '—'
  const then = new Date(value).getTime()
  if (Number.isNaN(then)) return '—'
  const diffSec = Math.max(0, Math.floor((nowMs - then) / 1000))
  if (diffSec < 45) return t('الآن')
  const minutes = Math.round(diffSec / 60)
  if (minutes < 60) return `منذ ${minutes.toLocaleString(getDateLocale())} دقيقة`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `منذ ${hours.toLocaleString(getDateLocale())} ساعة`
  const days = Math.round(hours / 24)
  if (days < 7) return `منذ ${days.toLocaleString(getDateLocale())} يوم`
  return formatBusinessDate(value)
}
