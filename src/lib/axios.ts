import axios, { type AxiosError } from 'axios'
import type { ApiEnvelope } from '@/types/global.type'
import { API_CONFIG } from './apiConfig'

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'http://logistics.test/api/v1'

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

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    // Let the browser set multipart boundary for file uploads.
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
  (error: AxiosError) => {
    const status = error.response?.status
    const url = error.config?.url || ''

    if (status === 401) {
      if (!url.includes('/login')) {
        localStorage.removeItem(API_CONFIG.storageKeys.token)
        localStorage.removeItem(API_CONFIG.storageKeys.authStore)
        window.location.href = '/login'
      }
    }

    if (status === 403) {
      console.error('Access denied')
      import('sonner').then(({ toast }) => {
        toast.error('ليس لديك صلاحية لتنفيذ هذا الإجراء')
      })
    }

    return Promise.reject(error)
  }
)

/**
 * Extract the 422 validation errors map from a failed Axios error.
 */
export function getValidationErrors(
  error: unknown
): Record<string, string[]> | null {
  if (!axios.isAxiosError<ApiEnvelope<null>>(error)) return null
  return error.response?.data?.errors ?? null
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
