import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { accountsHomePath, isAccountsDepartmentOnlyUser } from '@/features/finance/utils/accountsSession'
import { isRepresentativeDepartmentOnlyUser } from '../../utils/representativeQueue'
import {
  isTransportDepartmentOnlyUser,
  transportHomePath,
} from '@/features/transport/utils/transportSession'

interface HideMyShipmentsForRepresentativeProps {
  children: ReactNode
}

/** Specialized departments use their own queues instead of معاملاتي. */
export function HideMyShipmentsForRepresentative({ children }: HideMyShipmentsForRepresentativeProps) {
  const user = useAuthStore((state) => state.user)
  const hasPermission = useAuthStore((state) => state.hasPermission)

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
