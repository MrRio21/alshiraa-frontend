import { axiosInstance } from '@/lib/axios'
import { API_ROUTES } from '@/lib/apiConfig'

export interface ChangePasswordInput {
  current_password: string
  password: string
  password_confirmation: string
}

/** PUT /auth/change-password — changes the authenticated user's password. */
export const changePassword = async (data: ChangePasswordInput): Promise<void> => {
  await axiosInstance.put(API_ROUTES.auth.changePassword, data)
}
