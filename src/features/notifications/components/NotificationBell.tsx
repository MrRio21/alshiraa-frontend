import { useEffect, useRef, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Bell, CheckCheck, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EVENT_TYPE_LABELS, getEventTypeLabel } from '@/lib/eventLabels'
import { formatShipmentDateTime } from '@/features/shipments/utils/shipmentTableConstants'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { isRepresentativeSession } from '@/features/shipments/utils/followUpWorkspace'
import { isTransportDepartmentOnlyUser } from '@/features/transport/utils/transportSession'
import {
  useCanReadNotifications,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsInbox,
  useUnreadNotificationCount,
} from '../hooks/useNotifications'
import { useRealtimeNotifications } from '../hooks/useRealtimeNotifications'
import { pathForNotification } from '../utils/notificationNavigation'
import type { AppNotification } from '../types/notification.type'
import { t } from '@/i18n/t'

function titleOf(notification: AppNotification): string {
  if (t(EVENT_TYPE_LABELS[notification.event_type])) {
    return t(EVENT_TYPE_LABELS[notification.event_type])
  }
  const title = notification.title_ar?.trim()
  if (title && title !== notification.event_type) return title
  return getEventTypeLabel(notification.event_type)
}

function bodyOf(notification: AppNotification): string | null {
  const body = notification.body_ar?.trim()
  return body || null
}

export function NotificationBell() {
  const canRead = useCanReadNotifications()
  const user = useAuthStore((state) => state.user)
  const canOpenPaymentRequests = useAuthStore((state) =>
    state.hasPermission('payment-requests.index')
  )
  const canOpenTransportWorkQueue = useAuthStore((state) =>
    state.hasPermission('transport-work-queue.index')
  )
  const openRepresentativeWork = isRepresentativeSession(user)
  const openTransportWork = isTransportDepartmentOnlyUser(user)
  useRealtimeNotifications()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const { data: unreadCount = 0 } = useUnreadNotificationCount(canRead)
  const { data: inbox, isLoading } = useNotificationsInbox({ per_page: 15 }, open && canRead)
  const { mutate: markRead } = useMarkNotificationRead()
  const { mutate: markAllRead, isPending: markingAll } = useMarkAllNotificationsRead()
  const items = getPaginatedItems(inbox)

  useEffect(() => {
    if (!open) return
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    return () => document.removeEventListener('mousedown', onPointer)
  }, [open])

  if (!canRead) {
    return (
      <button type="button" className="relative btn-ghost p-2" disabled title={t('لا توجد صلاحية للإشعارات')}>
        <Bell className="w-4 h-4 text-slate-300" />
      </button>
    )
  }

  const openItem = (notification: AppNotification) => {
    if (!notification.read_at) markRead(notification.id)
    const path = pathForNotification(notification, {
      canOpenPaymentRequests,
      openRepresentativeWork,
      openTransportWork,
      canOpenTransportWorkQueue,
    })
    setOpen(false)
    if (path) navigate(path)
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        className="relative btn-ghost p-2"
        onClick={() => setOpen((value) => !value)}
        aria-label={t('الإشعارات')}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute top-1 start-1 min-w-[16px] rounded-full bg-red-500 px-1 text-[10px] font-semibold leading-4 text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-14 z-50 mt-2 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg sm:absolute sm:inset-x-auto sm:start-0 sm:top-full sm:w-[360px] sm:max-w-[calc(100vw-1.5rem)]">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3 py-2">
            <p className="text-sm font-semibold text-slate-800">{t('الإشعارات')}</p>
            <Button
              type="button"
              variant="ghost"
              className="h-8 px-2 text-xs"
              disabled={markingAll || unreadCount === 0}
              onClick={() => markAllRead()}
            >
              {markingAll ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCheck className="h-3.5 w-3.5" />}
              
              {t('تعليم الكل كمقروء')}
            </Button>
          </div>
          <div className="max-h-[min(420px,calc(100dvh-5rem))] overflow-y-auto">
            {isLoading ? (
              <div className="flex justify-center p-6">
                <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
              </div>
            ) : items.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">{t('لا توجد إشعارات')}</p>
            ) : (
              <ul>
                {items.map((item) => {
                  const unread = !item.read_at
                  return (
                    <li key={item.id} className={unread ? 'bg-sky-50/70' : 'bg-white'}>
                      <button
                        type="button"
                        className="w-full px-3 py-2.5 text-start hover:bg-slate-50"
                        onClick={() => openItem(item)}
                      >
                        <p className="text-sm font-medium text-slate-800">{titleOf(item)}</p>
                        {bodyOf(item) && (
                          <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-slate-600">
                            {bodyOf(item)}
                          </p>
                        )}
                        {item.transaction_number && (
                          <p className="mt-0.5 font-mono text-xs text-slate-500">{item.transaction_number}</p>
                        )}
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {unread ? t('غير مقروء') : t('مقروء')}
                          {' · '}
                          {formatShipmentDateTime(item.created_at)}
                        </p>
                      </button>
                      {unread && (
                        <div className="px-3 pb-2">
                          <button
                            type="button"
                            className="text-xs text-navy-700 hover:underline"
                            onClick={() => markRead(item.id)}
                          >
                            
                            {t('تعليم كمقروء')}
                          </button>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
          <div className="border-t border-slate-100 px-3 py-2">
            <Link
              to="/notifications"
              className="block text-center text-xs font-medium text-navy-700 hover:underline"
              onClick={() => setOpen(false)}
            >
              
              {t('عرض كل الإشعارات')}
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
