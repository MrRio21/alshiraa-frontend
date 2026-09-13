import { useState } from 'react'
import { Bell, CheckCheck, Loader2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Pagination } from '@/components/shared/Pagination'
import { EVENT_TYPE_LABELS, getEventTypeLabel } from '@/lib/eventLabels'
import { formatShipmentDateTime } from '@/features/shipments/utils/shipmentTableConstants'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { isRepresentativeSession } from '@/features/shipments/utils/followUpWorkspace'
import {
  isTransportDepartmentOnlyUser,
} from '@/features/transport/utils/transportSession'
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsInbox,
} from '../hooks/useNotifications'
import { pathForNotification } from '../utils/notificationNavigation'
import type { AppNotification } from '../types/notification.type'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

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

export function NotificationsPage() {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canOpenPaymentRequests = hasPermission('payment-requests.index')
  const openRepresentativeWork = isRepresentativeSession(user)
  const openTransportWork = isTransportDepartmentOnlyUser(user)
  const canOpenTransportWorkQueue = hasPermission('transport-work-queue.index')
  const [page, setPage] = useState(1)
  const { data, isLoading } = useNotificationsInbox({ page, per_page: 20 })
  const { mutate: markRead } = useMarkNotificationRead()
  const { mutate: markAllRead, isPending: markingAll } = useMarkAllNotificationsRead()
  const items = getPaginatedItems(data)
  const total = getTotalCount(data)

  const openItem = (notification: AppNotification) => {
    if (!notification.read_at) markRead(notification.id)
    const path = pathForNotification(notification, {
      canOpenPaymentRequests,
      openRepresentativeWork,
      openTransportWork,
      canOpenTransportWorkQueue,
    })
    if (path) navigate(path)
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 animate-slide-up">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <Bell className="h-5 w-5 text-navy-700" />
            <h1 className="text-xl font-bold text-slate-800">{t('الإشعارات')}</h1>
          </div>
          <p className="text-sm text-slate-500">{total.toLocaleString(getDateLocale())}  {t('إشعار')}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={markingAll}
          onClick={() => markAllRead()}
        >
          {markingAll ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCheck className="h-4 w-4" />}
          
          {t('تعليم الكل كمقروء')}
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
        </div>
      ) : items.length === 0 ? (
        <div className="card py-16 text-center text-sm text-slate-500">{t('لا توجد إشعارات')}</div>
      ) : (
        <ul className="card divide-y divide-slate-100 overflow-hidden">
          {items.map((item) => {
            const unread = !item.read_at
            const body = bodyOf(item)
            return (
              <li key={item.id} className={unread ? 'bg-sky-50/70' : 'bg-white'}>
                <button
                  type="button"
                  className="w-full px-4 py-3 text-start hover:bg-slate-50"
                  onClick={() => openItem(item)}
                >
                  <p className="text-sm font-medium text-slate-800">{titleOf(item)}</p>
                  {body && <p className="mt-1 text-sm leading-6 text-slate-600">{body}</p>}
                  {item.transaction_number && (
                    <p className="mt-0.5 font-mono text-xs text-slate-500">{item.transaction_number}</p>
                  )}
                  <p className="mt-1 text-[11px] text-slate-400">
                    {unread ? t('غير مقروء') : t('مقروء')}
                    {' · '}
                    {formatShipmentDateTime(item.created_at)}
                  </p>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {!isLoading && items.length > 0 && <Pagination meta={data?.meta} onPageChange={setPage} />}
    </div>
  )
}
