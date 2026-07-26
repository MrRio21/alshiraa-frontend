import { axiosInstance } from '@/lib/axios'
import { API_ROUTES } from '@/lib/apiConfig'
import type { AuthUser } from '../types/auth.type'
import { normalizeAuthUser } from '../utils/normalizeAuthUser'

/**
 * GET /auth/me
 * Returns the authenticated user with role names and effective permission names.
 * Self-service — requires authentication only, not `auth.me` permission.
 */
export const getCurrentUser = async (): Promise<AuthUser> => {
  const response = await axiosInstance.get(API_ROUTES.auth.me, {
    skipGlobalErrorHandler: true,
  })
  return normalizeAuthUser(response.data)
}
