import { useAuthStore } from '@/store/authStore'

/** Roles that may change an existing driver's code (the server enforces the same rule). */
const DRIVER_CODE_EDITOR_ROLES = ['developer', 'super-admin']

export function useCanEditDriverCode(): boolean {
  return useAuthStore((s) => s.hasRole(DRIVER_CODE_EDITOR_ROLES))
}
