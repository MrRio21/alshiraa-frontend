import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import type { ApiEnvelope } from '@/types/global.type'
import { API_CONFIG } from './apiConfig'
import { useAuthStore } from '@/store/authStore'

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'http://logistics.test/api/v1'

declare module 'axios' {
  export interface AxiosRequestConfig {
    /** When true, the response interceptor will not show global error toasts. */
    skipGlobalErrorHandler?: boolean
  }
}

export const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
  withCredentials: false,
  timeout: 15000,
})

function unwrapApiEnvelope(data: unknown): unknown {
  if (
    data &&
    typeof data === 'object' &&
    'success' in data &&
    'data' in data &&
    (data as ApiEnvelope<unknown>).success !== false
  ) {
    return unwrapApiEnvelope((data as ApiEnvelope<unknown>).data)
  }
  return data
}

function shouldSkipGlobalHandler(config?: InternalAxiosRequestConfig): boolean {
  return config?.skipGlobalErrorHandler === true
}

function isSelfServiceAuthUrl(url: string): boolean {
  return (
    url.includes('/auth/me') ||
    url.includes('/auth/profile') ||
    url.includes('/auth/change-password') ||
    url.includes('/auth/logout')
  )
}

let lastForbiddenToastAt = 0
const FORBIDDEN_TOAST_COOLDOWN_MS = 2000

function showForbiddenToast() {
  const now = Date.now()
  if (now - lastForbiddenToastAt < FORBIDDEN_TOAST_COOLDOWN_MS) return
  lastForbiddenToastAt = now
  import('sonner').then(({ toast }) => {
    toast.error('ليس لديك صلاحية لتنفيذ هذا الإجراء')
  })
}

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type']
    }
    return config
  },
  (error) => Promise.reject(error)
)

axiosInstance.interceptors.response.use(
  (response) => {
    response.data = unwrapApiEnvelope(response.data)
    return response
  },
  (error: AxiosError<ApiEnvelope<null>>) => {
    const status = error.response?.status
    const url = error.config?.url || ''
    const skipHandler = shouldSkipGlobalHandler(error.config)

    if (status === 401) {
      if (!url.includes('/auth/login')) {
        useAuthStore.getState().logout()
        localStorage.removeItem(API_CONFIG.storageKeys.authStore)

        if (window.location.pathname !== '/login') {
          window.location.href = '/login'
        }
      }
    }

    if (status === 403 && !skipHandler && !isSelfServiceAuthUrl(url)) {
      showForbiddenToast()
    }

    if (status === 409 && !skipHandler) {
      import('sonner').then(({ toast }) => {
        toast.error(getErrorMessage(error, 'تعارض — لا يمكن إتمام العملية'))
      })
    }

    return Promise.reject(error)
  }
)

/**
 * Extract the 422 validation errors map from a failed Axios error.
 */
export function getValidationErrors(error: unknown): Record<string, string[]> | null {
  if (!axios.isAxiosError(error)) return null
  const data = error.response?.data as ApiEnvelope<null> | undefined
  return data?.errors ?? null
}

/**
 * Extract a human-readable message from any API error.
 */
export function getErrorMessage(error: unknown, fallback = 'حدث خطأ غير متوقع'): string {
  if (!axios.isAxiosError<ApiEnvelope<null>>(error)) {
    if (error instanceof Error && error.message) return error.message
    return fallback
  }
  return error.response?.data?.message ?? error.message ?? fallback
}

/** Returns true when the global interceptor already surfaced this HTTP status. */
export function isGloballyHandledHttpError(error: unknown, status: number): boolean {
  return axios.isAxiosError(error) && error.response?.status === status
}
