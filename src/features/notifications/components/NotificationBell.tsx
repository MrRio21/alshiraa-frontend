import { useEffect, useRef, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Bell, CheckCheck, Loader2 } from 'lucide-react'
import i18n from '@/i18n/config'
import { Button } from '@/components/ui/button'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { isRepresentativeSession } from '@/features/shipments/utils/followUpWorkspace'
import { canOpenFinanceModule } from '@/features/shipments/utils/shipmentDepartmentSession'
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
import {
  formatNotificationRelativeTime,
  notificationBody,
  notificationIcon,
  notificationTitle,
  notificationTone,
  notificationToneStyles,
} from '../utils/notificationPresentation'
import type { AppNotification } from '../types/notification.type'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'

type Filter = 'all' | 'unread'

/** Keeps the browser tab title showing the unread count, e.g. "(3) GS TRANS UNITED". */
function useUnreadTitleBadge(unreadCount: number, active: boolean) {
  useEffect(() => {
    if (!active) return
    const applyTitle = () => {
      const base = t('appTitle', { ns: 'common' })
      document.title = unreadCount > 0 ? `(${unreadCount > 99 ? '99+' : unreadCount}) ${base}` : base
    }
    applyTitle()
    i18n.on('languageChanged', applyTitle)
    return () => {
      i18n.off('languageChanged', applyTitle)
    }
  }, [unreadCount, active])
}

export function NotificationBell() {
  const canRead = useCanReadNotifications()
  const user = useAuthStore((state) => state.user)
  const canOpenPaymentRequests = useAuthStore((state) =>
    state.hasPermission('payment-requests.index') && canOpenFinanceModule(state.user)
  )
  const canOpenFinanceTransportExpenses = useAuthStore((state) =>
    state.hasPermission('transport-expenses.index') && canOpenFinanceModule(state.user)
  )
  const canOpenTransportWorkQueue = useAuthStore((state) =>
    state.hasPermission('transport-work-queue.index')
  )
  const openRepresentativeWork = isRepresentativeSession(user)
  const openTransportWork = isTransportDepartmentOnlyUser(user)
  useRealtimeNotifications()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState<Filter>('all')
  const rootRef = useRef<HTMLDivElement>(null)
  const { data: unreadCount = 0 } = useUnreadNotificationCount(canRead)
  const { data: inbox, isLoading } = useNotificationsInbox(
    { per_page: 15, unread_only: filter === 'unread' },
    open && canRead
  )
  const { mutate: markRead } = useMarkNotificationRead()
  const { mutate: markAllRead, isPending: markingAll } = useMarkAllNotificationsRead()
  const items = getPaginatedItems(inbox)

  useUnreadTitleBadge(unreadCount, canRead)

  // Plays a short "ring" animation on the bell whenever unread count increases,
  // so an arriving notification is noticeable even without opening the panel.
  const previousUnreadRef = useRef(unreadCount)
  const [ringing, setRinging] = useState(false)
  useEffect(() => {
    if (unreadCount > previousUnreadRef.current) {
      setRinging(true)
      const timer = window.setTimeout(() => setRinging(false), 1300)
      previousUnreadRef.current = unreadCount
      return () => window.clearTimeout(timer)
    }
    previousUnreadRef.current = unreadCount
  }, [unreadCount])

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
        <Bell className="h-5 w-5 text-slate-300" />
      </button>
    )
  }

  const openItem = (notification: AppNotification) => {
    if (!notification.read_at) markRead(notification.id)
    const path = pathForNotification(notification, {
      canOpenPaymentRequests,
      canOpenFinanceTransportExpenses,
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
        className={cn(
          'relative btn-ghost p-2',
          unreadCount > 0 && 'bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700'
        )}
        onClick={() => setOpen((value) => !value)}
        aria-label={t('الإشعارات')}
      >
        <Bell className={cn('h-5 w-5', ringing && 'animate-bell-ring')} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -end-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold leading-none text-white ring-2 ring-white">
            {ringing && (
              <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-red-400" />
            )}
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-14 z-50 mt-2 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg sm:inset-x-auto sm:end-3 sm:w-[380px] sm:max-w-[calc(100vw-1.5rem)]">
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

          <div className="flex items-center gap-1.5 border-b border-slate-100 px-3 py-2">
            {(['all', 'unread'] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-medium transition-colors',
                  filter === value
                    ? 'bg-navy-700 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                )}
              >
                {value === 'all' ? t('الكل') : t('غير مقروء')}
              </button>
            ))}
          </div>

          <div className="max-h-[min(420px,calc(100dvh-5rem))] overflow-y-auto">
            {isLoading ? (
              <div className="flex justify-center p-6">
                <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
              </div>
            ) : items.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">{t('لا توجد إشعارات')}</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {items.map((item) => {
                  const unread = !item.read_at
                  const tone = notificationTone(item.event_type, item.severity)
                  const toneStyle = notificationToneStyles(tone)
                  const Icon = notificationIcon(item.event_type)
                  const body = notificationBody(item)
                  return (
                    <li key={item.id} className={unread ? 'bg-sky-50/60' : 'bg-white'}>
                      <button
                        type="button"
                        className="flex w-full items-start gap-2.5 px-3 py-2.5 text-start hover:bg-slate-50"
                        onClick={() => openItem(item)}
                      >
                        <span
                          className={cn(
                            'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                            toneStyle.iconBg
                          )}
                        >
                          <Icon className={cn('h-4 w-4', toneStyle.iconText)} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-start justify-between gap-2">
                            <span className="text-sm font-medium text-slate-800">
                              {notificationTitle(item)}
                            </span>
                            {unread && (
                              <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', toneStyle.dot)} />
                            )}
                          </span>
                          {body && (
                            <span className="mt-0.5 line-clamp-2 block text-xs leading-5 text-slate-600">
                              {body}
                            </span>
                          )}
                          <span className="mt-1 flex items-center gap-2">
                            {item.transaction_number && (
                              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
                                {item.transaction_number}
                              </span>
                            )}
                            <span className="text-[11px] text-slate-400">
                              {formatNotificationRelativeTime(item.created_at)}
                            </span>
                          </span>
                        </span>
                      </button>
                      {unread && (
                        <div className="px-3 pb-2 ps-[2.85rem]">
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
