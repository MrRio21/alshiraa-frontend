import { useQuery } from '@tanstack/react-query'
import { getCurrentUser } from '../api/getCurrentUser'
import { useAuthStore } from '@/store/authStore'
import { authKeys } from '@/lib/query-keys'
import { API_CONFIG } from '@/lib/apiConfig'

/**
 * Fetches the full authenticated user (roles + permissions) from /auth/me.
 * Used on app boot to rehydrate the store when a token already exists.
 */
export function useCurrentUser() {
  const setAuth = useAuthStore((state) => state.setAuth)
  const token = localStorage.getItem(API_CONFIG.storageKeys.token)

  return useQuery({
    queryKey: authKeys.me,
    queryFn: async () => {
      const user = await getCurrentUser()
      if (token) {
        setAuth(user, token)
      }
      return user
    },
    enabled: !!token,
    retry: false,
    staleTime: 1000 * 60 * 5,
  })
}
