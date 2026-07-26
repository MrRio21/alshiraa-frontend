import { Navigate } from 'react-router-dom'
import { useAuthStore, type UserRole } from '@/store/authStore'

interface ProtectedRouteProps {
  children: React.ReactNode
  /** Guard by role name(s) — e.g. ['admin', 'operations'] */
  allowedRoles?: UserRole[]
  /** Guard by a single Spatie permission string — e.g. 'shipments.create' */
  requiredPermission?: string
  /** Guard by any one of several Spatie permission strings. */
  requiredAnyPermission?: string[]
}

export function ProtectedRoute({
  children,
  allowedRoles,
  requiredPermission,
  requiredAnyPermission,
}: ProtectedRouteProps) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const hasRole = useAuthStore((state) => state.hasRole)
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const hasAnyPermission = useAuthStore((state) => state.hasAnyPermission)

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles && !hasRole(allowedRoles)) {
    return <Navigate to="/unauthorized" replace />
  }

  if (requiredPermission && !hasPermission(requiredPermission)) {
    return <Navigate to="/unauthorized" replace />
  }

  if (requiredAnyPermission && !hasAnyPermission(requiredAnyPermission)) {
    return <Navigate to="/unauthorized" replace />
  }

  return <>{children}</>
}
