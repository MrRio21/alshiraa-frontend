import { useState } from 'react'
import { Bell, CheckCheck, Loader2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Pagination } from '@/components/shared/Pagination'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { isRepresentativeSession } from '@/features/shipments/utils/followUpWorkspace'
import { canOpenFinanceModule } from '@/features/shipments/utils/shipmentDepartmentSession'
import {
  isTransportDepartmentOnlyUser,
} from '@/features/transport/utils/transportSession'
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsInbox,
} from '../hooks/useNotifications'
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
import { getDateLocale } from '@/i18n/locale'

type Filter = 'all' | 'unread'

export function NotificationsPage() {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canOpenPaymentRequests =
    hasPermission('payment-requests.index') && canOpenFinanceModule(user)
  const canOpenFinanceTransportExpenses =
    hasPermission('transport-expenses.index') && canOpenFinanceModule(user)
  const openRepresentativeWork = isRepresentativeSession(user)
  const openTransportWork = isTransportDepartmentOnlyUser(user)
  const canOpenTransportWorkQueue = hasPermission('transport-work-queue.index')
  const [page, setPage] = useState(1)
  const [filter, setFilter] = useState<Filter>('all')
  const { data, isLoading } = useNotificationsInbox({
    page,
    per_page: 20,
    unread_only: filter === 'unread',
  })
  const { mutate: markRead } = useMarkNotificationRead()
  const { mutate: markAllRead, isPending: markingAll } = useMarkAllNotificationsRead()
  const items = getPaginatedItems(data)
  const total = getTotalCount(data)

  const changeFilter = (value: Filter) => {
    setFilter(value)
    setPage(1)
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
          <p className="text-sm text-slate-500">{total.toLocaleString(getDateLocale())} {t('إشعار')}</p>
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

      <div className="flex items-center gap-2">
        {(['all', 'unread'] as const).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => changeFilter(value)}
            className={cn(
              'rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
              filter === value
                ? 'bg-navy-700 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            )}
          >
            {value === 'all' ? t('الكل') : t('غير مقروء')}
          </button>
        ))}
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
            const tone = notificationTone(item.event_type, item.severity)
            const toneStyle = notificationToneStyles(tone)
            const Icon = notificationIcon(item.event_type)
            const body = notificationBody(item)
            return (
              <li key={item.id} className={unread ? 'bg-sky-50/60' : 'bg-white'}>
                <button
                  type="button"
                  className="flex w-full items-start gap-3 px-4 py-3 text-start hover:bg-slate-50"
                  onClick={() => openItem(item)}
                >
                  <span
                    className={cn(
                      'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
                      toneStyle.iconBg
                    )}
                  >
                    <Icon className={cn('h-4 w-4', toneStyle.iconText)} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-2">
                      <span className="text-sm font-medium text-slate-800">{notificationTitle(item)}</span>
                      {unread && (
                        <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', toneStyle.dot)} />
                      )}
                    </span>
                    {body && <span className="mt-1 block text-sm leading-6 text-slate-600">{body}</span>}
                    <span className="mt-1.5 flex items-center gap-2">
                      {item.transaction_number && (
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600">
                          {item.transaction_number}
                        </span>
                      )}
                      <span className="text-[11px] text-slate-400">
                        {formatNotificationRelativeTime(item.created_at)}
                      </span>
                    </span>
                  </span>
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
