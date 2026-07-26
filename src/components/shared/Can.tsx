import type { ReactNode } from 'react'
import { useAuthStore } from '@/store/authStore'

interface CanProps {
  /** Render children only if the user holds this exact permission. */
  permission?: string
  /** Render children only if the user holds at least one of these permissions. */
  anyOf?: string[]
  /** Rendered when the permission check fails. Defaults to nothing. */
  fallback?: ReactNode
  children: ReactNode
}

/**
 * Single source of truth for permission-aware rendering (buttons, actions, sections).
 * Super-roles (developer/super-admin/admin bypass) are already handled inside
 * `useAuthStore.hasPermission` / `hasAnyPermission` — do not duplicate that logic here.
 *
 * @example
 * <Can permission="users.destroy">
 *   <DeleteButton />
 * </Can>
 */
export function Can({ permission, anyOf, fallback = null, children }: CanProps) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const hasAnyPermission = useAuthStore((state) => state.hasAnyPermission)

  const allowed = permission
    ? hasPermission(permission)
    : anyOf
      ? hasAnyPermission(anyOf)
      : true

  return allowed ? <>{children}</> : <>{fallback}</>
}
