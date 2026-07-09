import { axiosInstance } from '@/lib/axios'
import { API_ROUTES } from '@/lib/apiConfig'
import type { LoginInput } from '../schemas/login.schema'
import type { LoginData } from '../types/auth.type'

/**
 * POST /auth/login
 * Returns the Bearer token and minimal user info.
 * Call /auth/me immediately after to get roles and permissions.
 */
export const login = async (data: LoginInput): Promise<LoginData> => {
  const response = await axiosInstance.post<LoginData>(API_ROUTES.auth.login, data)
  return response.data
}
