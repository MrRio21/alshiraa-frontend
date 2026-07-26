import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { getCurrentUser } from '../api/getCurrentUser'
import { useAuthStore } from '@/store/authStore'
import { authKeys } from '@/lib/query-keys'
import { API_CONFIG } from '@/lib/apiConfig'

/**
 * Fetches the authenticated user (roles + permissions) from `/auth/me`.
 * Used on app boot to rehydrate the store when a token already exists.
 */
export function useCurrentUser() {
  const setAuth = useAuthStore((state) => state.setAuth)
  const logout = useAuthStore((state) => state.logout)
  const token = localStorage.getItem(API_CONFIG.storageKeys.token)

  return useQuery({
    queryKey: authKeys.me,
    queryFn: async () => {
      try {
        const user = await getCurrentUser()
        if (token) {
          setAuth(user, token)
        }
        return user
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          logout()
        }
        throw error
      }
    },
    enabled: !!token,
    retry: false,
    staleTime: 1000 * 60 * 5,
  })
}
