import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import {
  followUpHomePath,
  isFollowUpDepartmentOnlyUser,
} from '@/features/shipments/utils/shipmentDepartmentSession'

/** Follow-up officers work charges from the shipment workspace, not the accounts module. */
export function HideFinanceFromFollowUp() {
  const user = useAuthStore((state) => state.user)
  const hasPermission = useAuthStore((state) => state.hasPermission)

  if (isFollowUpDepartmentOnlyUser(user)) {
    return <Navigate to={followUpHomePath(hasPermission)} replace />
  }

  return <Outlet />
}
