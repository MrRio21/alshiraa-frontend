import { Navigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuthStore, type UserRole } from '@/store/authStore'

interface ProtectedRouteProps {
  children: React.ReactNode
  /** Guard by role name(s) — e.g. ['admin', 'operations'] */
  allowedRoles?: UserRole[]
  /** Guard by a single Spatie permission string — e.g. 'shipments.create' */
  requiredPermission?: string
  /** Guard by any one of several Spatie permission strings. */
  requiredAnyPermission?: string[]
  /** Guard by every listed Spatie permission string. */
  requiredAllPermissions?: string[]
}

function SessionLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f0f4f8]">
      <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
    </div>
  )
}

export function ProtectedRoute({
  children,
  allowedRoles,
  requiredPermission,
  requiredAnyPermission,
  requiredAllPermissions,
}: ProtectedRouteProps) {
  const isSessionReady = useAuthStore((state) => state.isSessionReady)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const hasRole = useAuthStore((state) => state.hasRole)
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const hasAnyPermission = useAuthStore((state) => state.hasAnyPermission)
  const hasAllPermissions = useAuthStore((state) => state.hasAllPermissions)

  // Do not treat the user as Guest until the session check finishes.
  if (!isSessionReady) {
    return <SessionLoading />
  }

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

  if (requiredAllPermissions && !hasAllPermissions(requiredAllPermissions)) {
    return <Navigate to="/unauthorized" replace />
  }

  return <>{children}</>
}
