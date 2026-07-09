/**
 * Universal envelope returned by every Laravel API endpoint.
 * The Axios response interceptor in src/lib/axios.ts automatically unwraps
 * this so consuming code receives `data` directly.
 */
export interface ApiEnvelope<T> {
  success: boolean
  message: string
  data: T
  locale: string
  errors?: Record<string, string[]>
}
