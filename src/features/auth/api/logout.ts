import { axiosInstance } from '@/lib/axios'
import { API_ROUTES } from '@/lib/apiConfig'

/**
 * POST /auth/logout
 * Revokes the current Sanctum personal access token server-side.
 */
export const logout = async (): Promise<void> => {
  await axiosInstance.post(API_ROUTES.auth.logout)
}
