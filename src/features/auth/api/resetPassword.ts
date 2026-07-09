import { axiosInstance } from '@/lib/axios'
import { API_ROUTES } from '@/lib/apiConfig'

export interface ResetPasswordInput {
  token: string
  email: string
  password: string
  password_confirmation: string
}

/** POST /auth/reset-password — resets the user's password using the emailed token. */
export const resetPassword = async (data: ResetPasswordInput): Promise<void> => {
  await axiosInstance.post(API_ROUTES.auth.resetPassword, data)
}
