import type { QueryClient } from '@tanstack/react-query'
import { getCurrentUser } from '../api/getCurrentUser'
import { authKeys } from '@/lib/query-keys'
import { API_CONFIG } from '@/lib/apiConfig'
import { useAuthStore } from '@/store/authStore'

/**
 * Refetches `/auth/me` and updates the persisted auth store.
 * Call after an admin changes roles/permissions for the logged-in user.
 */
export async function refreshAuthSession(queryClient?: QueryClient): Promise<void> {
  const token = localStorage.getItem(API_CONFIG.storageKeys.token)
  if (!token) return

  const user = await getCurrentUser()
  useAuthStore.getState().setAuth(user, token)

  if (queryClient) {
    await queryClient.invalidateQueries({ queryKey: authKeys.me })
    await queryClient.refetchQueries({ queryKey: authKeys.me })
  }
}
