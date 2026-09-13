import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Banknote, Bell, CircleCheck } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { disconnectEcho, isReverbConfigured, subscribeUserChannel } from '@/lib/echo'
import { notificationKeys, paymentRequestKeys } from '@/lib/query-keys'
import { useAuthStore } from '@/store/authStore'
import { API_CONFIG } from '@/lib/apiConfig'
import { EVENT_TYPE_LABELS, getEventTypeLabel } from '@/lib/eventLabels'
import { isRepresentativeSession } from '@/features/shipments/utils/followUpWorkspace'
import { isTransportDepartmentOnlyUser } from '@/features/transport/utils/transportSession'
import { pathForNotification } from '../utils/notificationNavigation'
import type { AppNotification } from '../types/notification.type'
import type { PaginatedResponse } from '@/types/api.type'
import { t } from '@/i18n/t'


const TOAST_DURATION_MS = 7000
const seenRealtimeIds = new Set<string>()

function notificationTitle(payload: AppNotification): string {
  if (t(EVENT_TYPE_LABELS[payload.event_type])) {
    return t(EVENT_TYPE_LABELS[payload.event_type])
  }
  const title = payload.title_ar?.trim()
  if (title && title !== payload.event_type) return title
  return getEventTypeLabel(payload.event_type)
}

function notificationBody(payload: AppNotification): string | undefined {
  const body = payload.body_ar?.trim()
  if (body) return body
  if (payload.transaction_number) return payload.transaction_number
  return undefined
}

function toastIcon(eventType: string) {
  if (eventType === 'payment_request_created') {
    return <Banknote className="h-5 w-5 text-amber-600" />
  }
  if (eventType === 'payment_request_paid') {
    return <CircleCheck className="h-5 w-5 text-emerald-600" />
  }
  return <Bell className="h-5 w-5 text-sky-700" />
}

function prependNotification(
  current: unknown,
  payload: AppNotification
): unknown {
  if (!current || typeof current !== 'object' || !('data' in current)) return current
  const page = current as PaginatedResponse<AppNotification>
  if (!Array.isArray(page.data)) return current
  if (page.data.some((item) => item.id === payload.id)) return current
  return {
    ...page,
    data: [{ ...payload, read_at: payload.read_at ?? null }, ...page.data],
    meta: page.meta
      ? { ...page.meta, total: (page.meta.total ?? page.data.length) + 1 }
      : page.meta,
  }
}

export function useRealtimeNotifications() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const userId = useAuthStore((state) => state.user?.id)
  const user = useAuthStore((state) => state.user)
  const canOpenPaymentRequests = useAuthStore((state) =>
    state.hasPermission('payment-requests.index')
  )
  const canOpenTransportWorkQueue = useAuthStore((state) =>
    state.hasPermission('transport-work-queue.index')
  )
  const canOpenPaymentRequestsRef = useRef(canOpenPaymentRequests)
  const canOpenTransportWorkQueueRef = useRef(canOpenTransportWorkQueue)
  const openRepresentativeWorkRef = useRef(isRepresentativeSession(user))
  const openTransportWorkRef = useRef(isTransportDepartmentOnlyUser(user))

  useEffect(() => {
    canOpenPaymentRequestsRef.current = canOpenPaymentRequests
    canOpenTransportWorkQueueRef.current = canOpenTransportWorkQueue
    openRepresentativeWorkRef.current = isRepresentativeSession(user)
    openTransportWorkRef.current = isTransportDepartmentOnlyUser(user)
  }, [canOpenPaymentRequests, canOpenTransportWorkQueue, user])

  useEffect(() => {
    seenRealtimeIds.clear()
  }, [userId])

  useEffect(() => {
    if (!userId) {
      disconnectEcho()
      return
    }

    const token = localStorage.getItem(API_CONFIG.storageKeys.token)
    if (!token) return

    const applyRealtime = (payload: AppNotification) => {
      if (!payload?.id || seenRealtimeIds.has(payload.id)) return
      seenRealtimeIds.add(payload.id)

      queryClient.setQueryData<number>(notificationKeys.unreadCount(), (current) => (current ?? 0) + 1)
      queryClient.setQueriesData({ queryKey: notificationKeys.lists() }, (current) =>
        prependNotification(current, payload)
      )

      if (payload.event_type.startsWith('payment_request_')) {
        queryClient.invalidateQueries({ queryKey: paymentRequestKeys.lists() })
      }

      const path = pathForNotification(payload, {
        canOpenPaymentRequests: canOpenPaymentRequestsRef.current,
        openRepresentativeWork: openRepresentativeWorkRef.current,
        openTransportWork: openTransportWorkRef.current,
        canOpenTransportWorkQueue: canOpenTransportWorkQueueRef.current,
      })
      const title = notificationTitle(payload)
      const description = notificationBody(payload)

      toast.custom(
        (toastId) => (
          <button
            type="button"
            className="flex w-[360px] max-w-[calc(100vw-2rem)] items-start gap-3 rounded-lg border border-slate-200 bg-white p-3 text-start shadow-lg"
            onClick={() => {
              toast.dismiss(toastId)
              if (path) navigate(path)
            }}
          >
            <span className="mt-0.5 shrink-0">{toastIcon(payload.event_type)}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-slate-900">{title}</span>
              {description ? (
                <span className="mt-0.5 block text-xs leading-5 text-slate-600">{description}</span>
              ) : null}
            </span>
          </button>
        ),
        { id: payload.id, duration: TOAST_DURATION_MS, position: 'top-left' }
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
