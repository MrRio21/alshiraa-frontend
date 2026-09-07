import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { managementKeys } from '@/lib/query-keys'
import { useAuthStore } from '@/store/authStore'
import { accessControlService } from '../api/accessControlService'
import { MANAGEMENT_ACCESS_CONTROL_USER_VIEW } from '../constants/permissions'

export function useAccessControlUser(id: number | undefined, enabled = true) {
  const canView = useAuthStore((state) => state.hasPermission(MANAGEMENT_ACCESS_CONTROL_USER_VIEW))

  return useQuery({
    queryKey: managementKeys.accessControlUser(id ?? 0),
    queryFn: () => accessControlService.getUser(id!),
    enabled: enabled && canView && id != null && id > 0,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && [403, 404].includes(error.response?.status ?? 0)) {
        return false
      }
      return count < 1
    },
  })
}
