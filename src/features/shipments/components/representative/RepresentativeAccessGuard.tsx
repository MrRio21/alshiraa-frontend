import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { canShowRepresentativeQueue } from '../../utils/representativeQueue'

interface RepresentativeAccessGuardProps {
  children: ReactNode
  /** Required for representative-department users. Privileged roles bypass this. */
  requiredPermission: string
}

export function RepresentativeAccessGuard({
  children,
  requiredPermission,
}: RepresentativeAccessGuardProps) {
  const user = useAuthStore((state) => state.user)
  const hasPermission = useAuthStore((state) => state.hasPermission)

  if (!canShowRepresentativeQueue(user, hasPermission, requiredPermission)) {
    return <Navigate to="/unauthorized" replace />
  }

  return <>{children}</>
}
