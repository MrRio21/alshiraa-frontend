import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { accountsHomePath, isAccountsDepartmentOnlyUser } from '@/features/finance/utils/accountsSession'
import {
  hasRepresentativeQueuePrivilegedRole,
  isRepresentativeDepartmentOnlyUser,
} from '../../utils/representativeQueue'
import {
  isTransportDepartmentOnlyUser,
  transportHomePath,
} from '@/features/transport/utils/transportSession'

interface HideMyShipmentsForRepresentativeProps {
  children: ReactNode
}

function isMyShipmentsListPath(pathname: string): boolean {
  return pathname === '/shipments/my' || pathname === '/shipments/my/'
}

/** Specialized departments and privileged roles use other surfaces instead of معاملاتي. */
export function HideMyShipmentsForRepresentative({ children }: HideMyShipmentsForRepresentativeProps) {
  const location = useLocation()
  const user = useAuthStore((state) => state.user)
  const hasPermission = useAuthStore((state) => state.hasPermission)

  // Privileged roles: hide the personal queue list only (workspaces stay reachable via deep links).
  if (hasRepresentativeQueuePrivilegedRole(user) && isMyShipmentsListPath(location.pathname)) {
    return <Navigate to="/shipments" replace />
  }

  if (isRepresentativeDepartmentOnlyUser(user)) {
    return <Navigate to="/shipments/representative" replace />
  }

  if (isAccountsDepartmentOnlyUser(user)) {
    return <Navigate to={accountsHomePath(hasPermission)} replace />
  }

  if (isTransportDepartmentOnlyUser(user)) {
    return <Navigate to={transportHomePath(hasPermission)} replace />
  }

  return <>{children}</>
}
