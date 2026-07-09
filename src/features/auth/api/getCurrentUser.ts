import { axiosInstance } from '@/lib/axios'
import { API_ROUTES } from '@/lib/apiConfig'
import type { AuthUser } from '../types/auth.type'

/**
 * GET /auth/me
 * Returns the full authenticated user including Spatie roles and permissions.
 * Requires a valid Bearer token to be present.
 */
export const getCurrentUser = async (): Promise<AuthUser> => {
  const response = await axiosInstance.get<AuthUser>(API_ROUTES.auth.me)
  return response.data
}
