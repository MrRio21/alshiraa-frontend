import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  AppNotification,
  NotificationsListParams,
} from '../types/notification.type'

export const notificationService = {
  list: async (params?: NotificationsListParams): Promise<PaginatedResponse<AppNotification>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<AppNotification>>('/notifications', {
      params: {
        per_page: params?.per_page ?? 15,
        page: params?.page,
        unread_only: params?.unread_only ? 1 : undefined,
        module: params?.module,
      },
      skipGlobalErrorHandler: true,
    })
    return normalizePaginatedResponse(res.data)
  },

  unreadCount: async (): Promise<number> => {
    const res = await axiosInstance.get<{ unread_count?: number } | number>(
      '/notifications/unread-count',
      { skipGlobalErrorHandler: true }
    )
    const data = res.data
    if (typeof data === 'number') return data
    if (data && typeof data === 'object' && typeof data.unread_count === 'number') {
      return data.unread_count
    }
    return 0
  },

  markRead: async (id: string): Promise<AppNotification> => {
    const res = await axiosInstance.post<AppNotification>(`/notifications/${id}/read`, undefined, {
      skipGlobalErrorHandler: true,
    })
    return res.data
  },

  markAllRead: async (): Promise<{ unread_count?: number }> => {
    const res = await axiosInstance.post<{ unread_count?: number }>(
      '/notifications/read-all',
      undefined,
      { skipGlobalErrorHandler: true }
    )
    return res.data ?? { unread_count: 0 }
  },
}
