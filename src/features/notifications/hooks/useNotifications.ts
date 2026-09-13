import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { toast } from 'sonner'
import { notificationKeys } from '@/lib/query-keys'
import { useAuthStore } from '@/store/authStore'
import { notificationService } from '../api/notificationService'
import type { NotificationsListParams } from '../types/notification.type'
import { t } from '@/i18n/t'

export const NOTIFICATIONS_INDEX_PERMISSION = 'notifications.index'
export const NOTIFICATIONS_READ_PERMISSION = 'notifications.read'

export function useCanReadNotifications() {
  return useAuthStore(
    (state) =>
      state.hasPermission(NOTIFICATIONS_INDEX_PERMISSION) ||
      state.hasPermission(NOTIFICATIONS_READ_PERMISSION)
  )
}

export function useNotificationsInbox(params?: NotificationsListParams, enabled = true) {
  const canRead = useCanReadNotifications()
  return useQuery({
    queryKey: notificationKeys.list(params),
    queryFn: () => notificationService.list(params),
    enabled: enabled && canRead,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}

export function useUnreadNotificationCount(enabled = true) {
  const canRead = useCanReadNotifications()
  return useQuery({
    queryKey: notificationKeys.unreadCount(),
    queryFn: () => notificationService.unreadCount(),
    enabled: enabled && canRead,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => notificationService.markRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.all })
    },
  })
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => notificationService.markAllRead(),
    onSuccess: () => {
      queryClient.setQueryData(notificationKeys.unreadCount(), 0)
      queryClient.invalidateQueries({ queryKey: notificationKeys.all })
      toast.success(t('تم تعليم كل الإشعارات كمقروءة'))
    },
  })
}
