import { useAuthStore } from '@/store/authStore'

/**
 * Convenience hook that exposes the full auth surface in one call.
 * Prefer this over importing `useAuthStore` directly in components.
 */
export function useAuth() {
  const user = useAuthStore((state) => state.user)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const isSessionReady = useAuthStore((state) => state.isSessionReady)
  const setAuth = useAuthStore((state) => state.setAuth)
  const logout = useAuthStore((state) => state.logout)
  const hasRole = useAuthStore((state) => state.hasRole)
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const hasAnyPermission = useAuthStore((state) => state.hasAnyPermission)
  const hasAllPermissions = useAuthStore((state) => state.hasAllPermissions)

  return {
    user,
    isAuthenticated,
    isSessionReady,
    setAuth,
    logout,
    hasRole,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    /** Aliases matching the foundation permission helpers. */
    can: hasPermission,
    canAny: hasAnyPermission,
    canAll: hasAllPermissions,
    /** The user's primary role name (first in the list), or null. */
    primaryRole: user?.roles[0] ?? null,
  }
}
