import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { ChevronLeft } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { disconnectEcho, isReverbConfigured, subscribeUserChannel } from '@/lib/echo'
import { financeTransportExpenseKeys, notificationKeys, paymentRequestKeys } from '@/lib/query-keys'
import { useAuthStore } from '@/store/authStore'
import { API_CONFIG } from '@/lib/apiConfig'
import { isRepresentativeSession } from '@/features/shipments/utils/followUpWorkspace'
import { canOpenFinanceModule } from '@/features/shipments/utils/shipmentDepartmentSession'
import { isTransportDepartmentOnlyUser } from '@/features/transport/utils/transportSession'
import { pathForNotification } from '../utils/notificationNavigation'
import { notificationExistsInInbox, upsertNotificationInPage } from '../utils/notificationInboxCache'
import {
  notificationBody,
  notificationIcon,
  notificationTitle,
  notificationTone,
  notificationToneStyles,
} from '../utils/notificationPresentation'
import type { AppNotification } from '../types/notification.type'
import { cn } from '@/lib/utils'
import { t, useI18nLanguage } from '@/i18n/t'
import { playDriverAlert } from '@/lib/alertSound'
import { syncPushSubscription } from '@/lib/webPush'

const TOAST_DURATION_MS = 7000
const TOAST_DURATION_URGENT_MS = 12000
const seenRealtimeIds = new Set<string>()

export function useRealtimeNotifications() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const userId = useAuthStore((state) => state.user?.id)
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
  const canOpenPaymentRequestsRef = useRef(canOpenPaymentRequests)
  const canOpenFinanceTransportExpensesRef = useRef(canOpenFinanceTransportExpenses)
  const canOpenTransportWorkQueueRef = useRef(canOpenTransportWorkQueue)
  const openRepresentativeWorkRef = useRef(isRepresentativeSession(user))
  const openTransportWorkRef = useRef(isTransportDepartmentOnlyUser(user))

  useEffect(() => {
    canOpenPaymentRequestsRef.current = canOpenPaymentRequests
    canOpenFinanceTransportExpensesRef.current = canOpenFinanceTransportExpenses
    canOpenTransportWorkQueueRef.current = canOpenTransportWorkQueue
    openRepresentativeWorkRef.current = isRepresentativeSession(user)
    openTransportWorkRef.current = isTransportDepartmentOnlyUser(user)
  }, [canOpenPaymentRequests, canOpenFinanceTransportExpenses, canOpenTransportWorkQueue, user])

  useEffect(() => {
    seenRealtimeIds.clear()
  }, [userId])

  // Service worker bridge: a tapped push notification opens its page here,
  // the worker learns the language, and this device stays linked to the
  // signed-in account.
  const language = useI18nLanguage()
  useEffect(() => {
    if (!userId || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === 'navigate' && typeof event.data.url === 'string') navigate(event.data.url)
    }
    navigator.serviceWorker.addEventListener('message', onMessage)
    navigator.serviceWorker.ready
      .then((registration) => registration.active?.postMessage({ type: 'locale', locale: language }))
      .catch(() => undefined)
    void syncPushSubscription()
    return () => navigator.serviceWorker.removeEventListener('message', onMessage)
  }, [navigate, userId, language])

  // Ask once for OS notification permission so events still reach the employee
  // when the ERP tab is in the background (another tab, another app).
  useEffect(() => {
    if (!userId) return
    if (typeof window === 'undefined' || !('Notification' in window)) return
    if (Notification.permission === 'default') {
      Notification.requestPermission().catch(() => undefined)
    }
  }, [userId])

  useEffect(() => {
    if (!userId) {
      disconnectEcho()
      return
    }

    const token = localStorage.getItem(API_CONFIG.storageKeys.token)
    if (!token) return

    const applyRealtime = (payload: AppNotification) => {
      if (!payload?.id) return

      const alreadySeen = seenRealtimeIds.has(payload.id)
      seenRealtimeIds.add(payload.id)

      const cachedLists = queryClient.getQueriesData({ queryKey: notificationKeys.lists() })
      const alreadyInInbox = cachedLists.some(([, data]) => notificationExistsInInbox(data, payload.id).exists)

      queryClient.setQueriesData({ queryKey: notificationKeys.lists() }, (current) =>
        upsertNotificationInPage(current, payload).next
      )

      if (!alreadySeen && !alreadyInInbox && payload.read_at == null) {
        queryClient.setQueryData<number>(notificationKeys.unreadCount(), (current) => (current ?? 0) + 1)
      }

      if (payload.event_type.startsWith('payment_request_')) {
        queryClient.invalidateQueries({ queryKey: paymentRequestKeys.lists() })
      }
      if (payload.event_type === 'expense_submitted') {
        queryClient.invalidateQueries({ queryKey: financeTransportExpenseKeys.all })
      }

      const path = pathForNotification(payload, {
        canOpenPaymentRequests: canOpenPaymentRequestsRef.current,
        canOpenFinanceTransportExpenses: canOpenFinanceTransportExpensesRef.current,
        openRepresentativeWork: openRepresentativeWorkRef.current,
        openTransportWork: openTransportWorkRef.current,
        canOpenTransportWorkQueue: canOpenTransportWorkQueueRef.current,
      })
      const title = notificationTitle(payload)
      const description = notificationBody(payload, { fallbackToTransaction: true })
      const tone = notificationTone(payload.event_type, payload.severity)
      const toneStyle = notificationToneStyles(tone)
      const Icon = notificationIcon(payload.event_type)
      const isUrgent = tone === 'urgent'

      // Drivers must notice a new trip or document: sound + vibration.
      if (!alreadySeen && payload.event_type.startsWith('driver_')) {
        playDriverAlert()
      }

      // If the tab isn't in view, a toast alone won't be seen — surface an OS-level
      // notification too (best-effort; silently no-ops without permission/support).
      if (
        typeof document !== 'undefined' &&
        document.hidden &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          const osNotification = new Notification(title, {
            body: description ?? undefined,
            tag: payload.id,
          })
          osNotification.onclick = () => {
            window.focus()
            osNotification.close()
            if (path) navigate(path)
          }
        } catch {
          // Notification API can throw in some embedded/webview contexts — ignore.
        }
      }

      toast.custom(
        (toastId) => (
          <button
            type="button"
            className={cn(
              'flex w-[360px] max-w-[calc(100vw-2rem)] items-start gap-3 rounded-lg border-s-4 bg-white p-3 text-start shadow-lg',
              toneStyle.border
            )}
            onClick={() => {
              toast.dismiss(toastId)
              if (path) navigate(path)
            }}
          >
            <span className={cn('mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full', toneStyle.iconBg)}>
              <Icon className={cn('h-4 w-4', toneStyle.iconText)} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-slate-900">{title}</span>
              {description ? (
                <span className="mt-0.5 line-clamp-2 block text-xs leading-5 text-slate-600">
                  {description}
                </span>
              ) : null}
              {path && (
                <span className="mt-1 flex items-center gap-0.5 text-[11px] font-medium text-navy-700">
                  {t('فتح')}
                  <ChevronLeft className="h-3 w-3 rtl:rotate-180" />
                </span>
              )}
            </span>
          </button>
        ),
        {
          id: payload.id,
          duration: isUrgent ? TOAST_DURATION_URGENT_MS : TOAST_DURATION_MS,
          position: 'top-left',
        }
      )
    }

    if (!isReverbConfigured()) {
      const timer = window.setInterval(() => {
        queryClient.invalidateQueries({ queryKey: notificationKeys.unreadCount() })
        queryClient.invalidateQueries({ queryKey: notificationKeys.lists() })
      }, 60_000)
      return () => window.clearInterval(timer)
    }

    return subscribeUserChannel<AppNotification>(userId, token, applyRealtime)
  }, [navigate, queryClient, userId])
}
