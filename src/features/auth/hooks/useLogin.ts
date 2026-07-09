import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { login } from '../api/login'
import { getCurrentUser } from '../api/getCurrentUser'
import { useAuthStore } from '@/store/authStore'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import { API_CONFIG } from '@/lib/apiConfig'
import type { LoginInput } from '../schemas/login.schema'

export function useLogin() {
  const navigate = useNavigate()
  const setAuth = useAuthStore((state) => state.setAuth)

  return useMutation({
    mutationFn: async (credentials: LoginInput) => {
      // Step A: Authenticate — get token + minimal user info
      const loginData = await login(credentials)

      // Step B: Persist the token immediately so the /me request is authorized
      localStorage.setItem(API_CONFIG.storageKeys.token, loginData.token)

      // Step C: Fetch the full user profile (Spatie roles + permissions)
      const user = await getCurrentUser()

      return { user, token: loginData.token }
    },

    onSuccess: ({ user, token }) => {
      // Commit the full user + token to the persisted Zustand store
      setAuth(user, token)
      toast.success(`مرحباً ${user.name}، تم تسجيل الدخول بنجاح`)
      navigate('/', { replace: true })
    },

    onError: (error: unknown) => {
      // If the token was stored before /me failed, clean it up
      localStorage.removeItem(API_CONFIG.storageKeys.token)

      // API contract: invalid credentials → 422 with errors.email
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors?.email?.[0]) {
        toast.error(fieldErrors.email[0])
        return
      }
      if (fieldErrors?.password?.[0]) {
        toast.error(fieldErrors.password[0])
        return
      }

      toast.error(getErrorMessage(error, 'فشل تسجيل الدخول'))
    },
  })
}
