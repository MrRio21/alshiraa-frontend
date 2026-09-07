import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { managementKeys } from '@/lib/query-keys'
import { useAuthStore } from '@/store/authStore'
import { accessControlService } from '../api/accessControlService'
import { MANAGEMENT_ACCESS_CONTROL_VIEW } from '../constants/permissions'

export function useAccessControlRoleCompare(roles: string[], enabled = true) {
  const canView = useAuthStore((state) => state.hasPermission(MANAGEMENT_ACCESS_CONTROL_VIEW))
  const selected = roles.map((role) => role.trim()).filter(Boolean)
  const canFetch = selected.length >= 2 && selected.length <= 5

  return useQuery({
    queryKey: managementKeys.accessControlRoleCompare(selected),
    queryFn: () => accessControlService.compareRoles(selected),
    enabled: enabled && canView && canFetch,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && [403, 422].includes(error.response?.status ?? 0)) {
        return false
      }
      return count < 1
    },
  })
}
