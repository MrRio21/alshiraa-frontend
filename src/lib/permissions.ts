import { useAuthStore } from '@/store/authStore'

/** True if the current user holds the given Spatie permission (or a super-role). */
export function can(permission: string): boolean {
  return useAuthStore.getState().hasPermission(permission)
}

/** True if the current user holds at least one of the given permissions. */
export function canAny(permissions: string[]): boolean {
  return useAuthStore.getState().hasAnyPermission(permissions)
}

/** True if the current user holds every given permission. */
export function canAll(permissions: string[]): boolean {
  return useAuthStore.getState().hasAllPermissions(permissions)
}
