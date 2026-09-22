import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { isClientsModulePath } from '@/config/moduleNavigation'
import { useAuthStore } from '@/store/authStore'
import { isRepresentativeDepartmentOnlyUser } from '../../utils/representativeQueue'

/** Representatives work delivery orders, not master-data screens. */
export function HideMasterDataFromRepresentative() {
  const location = useLocation()
  const user = useAuthStore((state) => state.user)

  if (isRepresentativeDepartmentOnlyUser(user) && isClientsModulePath(location.pathname)) {
    return <Navigate to="/shipments/representative" replace />
  }

  return <Outlet />
}
