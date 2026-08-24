import { useEffect } from 'react'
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
  const setSessionReady = useAuthStore((state) => state.setSessionReady)
  const token = localStorage.getItem(API_CONFIG.storageKeys.token)

  useEffect(() => {
    if (!token) {
      setSessionReady(true)
    }
  }, [token, setSessionReady])

  const query = useQuery({
    queryKey: authKeys.me,
    queryFn: async () => {
      try {
        const user = await getCurrentUser()
        const currentToken = localStorage.getItem(API_CONFIG.storageKeys.token)
        if (currentToken) {
          setAuth(user, currentToken)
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

  useEffect(() => {
    if (!token) return
    if (query.isFetched || query.isError) {
      setSessionReady(true)
    }
  }, [token, query.isFetched, query.isError, setSessionReady])

  return query
}
