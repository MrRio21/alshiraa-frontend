import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { managementKeys } from '@/lib/query-keys'
import { useAuthStore } from '@/store/authStore'
import { accessControlService } from '../api/accessControlService'
import { MANAGEMENT_ACCESS_CONTROL_VIEW } from '../constants/permissions'

export function useAccessControlOverview(enabled = true) {
  const canView = useAuthStore((state) => state.hasPermission(MANAGEMENT_ACCESS_CONTROL_VIEW))

  return useQuery({
    queryKey: managementKeys.accessControlOverview(),
    queryFn: () => accessControlService.getOverview(),
    enabled: enabled && canView,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}
