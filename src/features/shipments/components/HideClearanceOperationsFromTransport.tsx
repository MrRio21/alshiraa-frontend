import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import {
  isTransportDepartmentOnlyUser,
  transportHomePath,
} from '@/features/transport/utils/transportSession'

interface HideClearanceOperationsFromTransportProps {
  children: ReactNode
}

/** Transport-department employees use Work Queue, not Clearance operational pages. */
export function HideClearanceOperationsFromTransport({
  children,
}: HideClearanceOperationsFromTransportProps) {
  const user = useAuthStore((state) => state.user)
  const hasPermission = useAuthStore((state) => state.hasPermission)

  if (isTransportDepartmentOnlyUser(user)) {
    return <Navigate to={transportHomePath(hasPermission)} replace />
  }

  return <>{children}</>
}
