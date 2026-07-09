import { axiosInstance } from '@/lib/axios'
import { API_ROUTES } from '@/lib/apiConfig'

export interface ForgotPasswordInput {
  email: string
}

/** POST /auth/forgot-password — sends a password-reset link to the user's email. */
export const forgotPassword = async (data: ForgotPasswordInput): Promise<void> => {
  await axiosInstance.post(API_ROUTES.auth.forgotPassword, data)
}
