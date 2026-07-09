import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AuthUser } from '@/features/auth/types/auth.type'

/**
 * Kept as `string` so existing route guards that do
 * `allowedRoles?: UserRole[]` continue to compile unchanged.
 */
export type UserRole = string

/** Role names that grant full access without permission checks. */
const SUPER_ROLES = ['admin', 'super-admin'] as const

interface AuthState {
  user: AuthUser | null
  isAuthenticated: boolean
  setAuth: (user: AuthUser, token: string) => void
  logout: () => void
  /** True if the user holds at least one of the given role names. */
  hasRole: (roles: string[]) => boolean
  /** True if the user has an explicit permission OR holds a super-role. */
  hasPermission: (permission: string) => boolean
  /** True if the user has at least one of the given permissions. */
  hasAnyPermission: (permissions: string[]) => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,

      setAuth: (user, token) => {
        localStorage.setItem('auth_token', token)
        set({ user, isAuthenticated: true })
      },

      logout: () => {
        localStorage.removeItem('auth_token')
        set({ user: null, isAuthenticated: false })
      },

      hasRole: (roles) => {
        const { user } = get()
        if (!user) return false
        return user.roles.some((r) => roles.includes(r.name))
      },

      hasPermission: (permission) => {
        const { user } = get()
        if (!user) return false
        // Super-roles bypass individual permission checks
        if (user.roles.some((r) => (SUPER_ROLES as readonly string[]).includes(r.name))) {
          return true
        }
        return user.permissions.includes(permission)
      },

      hasAnyPermission: (permissions) => {
        const { user } = get()
        if (!user) return false
        if (user.roles.some((r) => (SUPER_ROLES as readonly string[]).includes(r.name))) {
          return true
        }
        return permissions.some((p) => user.permissions.includes(p))
      },
    }),
    {
      name: 'gsl-auth-storage',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)
