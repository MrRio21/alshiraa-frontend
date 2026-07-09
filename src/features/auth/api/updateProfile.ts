import { axiosInstance } from '@/lib/axios'
import { API_ROUTES } from '@/lib/apiConfig'
import type { AuthUser } from '../types/auth.type'

export interface UpdateProfileInput {
  name: string
  email: string
}

/** PUT /auth/profile — updates the authenticated user's name and email. */
export const updateProfile = async (data: UpdateProfileInput): Promise<AuthUser> => {
  const response = await axiosInstance.put<AuthUser>(API_ROUTES.auth.profile, data)
  return response.data
}
