/**
 * Universal envelope returned by every Laravel API endpoint (Backend V5).
 * The Axios response interceptor in src/lib/axios.ts automatically unwraps
 * success envelopes so consuming code receives `data` directly.
 *
 * Success: `{ success: true, message, data, locale }`
 * Error:   `{ success: false, message, data: null, locale, errors? }`
 */
export interface ApiEnvelope<T> {
  success: boolean
  message: string
  data: T
  locale: string
  errors?: Record<string, string[]>
}

/** Alias used across the foundation layer. */
export type ApiResponse<T> = ApiEnvelope<T>

/** Laravel 422 validation error map: field → messages[]. */
export type ApiValidationErrors = Record<string, string[]>

/**
 * Error envelope body (401 / 403 / 409 / 422 / …).
 * `errors` is present for 422 validation and optionally for 409 conflicts.
 */
export interface ApiErrorBody {
  success: false
  message: string
  data: null
  locale: string
  errors?: ApiValidationErrors
}
