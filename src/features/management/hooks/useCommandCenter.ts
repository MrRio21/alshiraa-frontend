import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { managementKeys } from '@/lib/query-keys'
import { useAuthStore } from '@/store/authStore'
import { managementService } from '../api/managementService'
import { MANAGEMENT_DASHBOARD_VIEW } from '../constants/permissions'

export function useCommandCenter(enabled = true) {
  const canView = useAuthStore((state) => state.hasPermission(MANAGEMENT_DASHBOARD_VIEW))

  return useQuery({
    queryKey: managementKeys.commandCenter(),
    queryFn: () => managementService.getCommandCenter(),
    enabled: enabled && canView,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}
