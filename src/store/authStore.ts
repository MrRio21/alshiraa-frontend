import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AuthUser } from '@/features/auth/types/auth.type'

/**
 * Kept as `string` so existing route guards that do
 * `allowedRoles?: UserRole[]` continue to compile unchanged.
 */
export type UserRole = string

/**
 * Role names that grant full access without individual permission checks.
 * Must match Backend Gate::before (developer / super-admin only).
 * `admin` is intentionally excluded — it relies on explicit Spatie permissions.
 */
const SUPER_ROLES = ['developer', 'super-admin'] as const

function hasSuperRole(roles: string[]): boolean {
  return roles.some((role) => (SUPER_ROLES as readonly string[]).includes(role))
}

/**
 * The few permissions held by developers only; super-admin gets every other
 * one (Backend DevOnlyPermissions).
 */
const DEV_ONLY_PERMISSIONS: readonly string[] = [
  'shipment-services.view-deleted',
  'auth.register',
  'user-roles.assign-privileged',
  'users.manage-developers',
]

function grants(user: AuthUser, permission: string): boolean {
  if (user.roles.includes('developer')) return true
  if (DEV_ONLY_PERMISSIONS.includes(permission)) return user.permissions.includes(permission)
  if (hasSuperRole(user.roles)) return true
  return user.permissions.includes(permission)
}

interface AuthState {
  user: AuthUser | null
  isAuthenticated: boolean
  /**
   * False while a Bearer token exists and `/auth/me` has not settled yet.
   * Prevents treating the user as a Guest before the session check finishes.
   */
  isSessionReady: boolean
  setAuth: (user: AuthUser, token: string) => void
  setSessionReady: (ready: boolean) => void
  logout: () => void
  /** True if the user holds at least one of the given role names. */
  hasRole: (roles: string[]) => boolean
  /** True if the user has an explicit permission OR holds a super-role. */
  hasPermission: (permission: string) => boolean
  /** True if the user has at least one of the given permissions. */
  hasAnyPermission: (permissions: string[]) => boolean
  /** True if the user has every given permission (or a super-role). */
  hasAllPermissions: (permissions: string[]) => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isSessionReady: !localStorage.getItem('auth_token'),

      setAuth: (user, token) => {
        localStorage.setItem('auth_token', token)
        set({ user, isAuthenticated: true, isSessionReady: true })
      },

      setSessionReady: (ready) => set({ isSessionReady: ready }),

      logout: () => {
        localStorage.removeItem('auth_token')
        set({ user: null, isAuthenticated: false, isSessionReady: true })
      },

      hasRole: (roles) => {
        const { user } = get()
        if (!user) return false
        return user.roles.some((roleName) => roles.includes(roleName))
      },

      hasPermission: (permission) => {
        const { user } = get()
        if (!user) return false
        return grants(user, permission)
      },

      hasAnyPermission: (permissions) => {
        const { user } = get()
        if (!user) return false
        if (permissions.length === 0) return hasSuperRole(user.roles)
        return permissions.some((p) => grants(user, p))
      },

      hasAllPermissions: (permissions) => {
        const { user } = get()
        if (!user) return false
        return permissions.every((p) => grants(user, p))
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

export { SUPER_ROLES }
