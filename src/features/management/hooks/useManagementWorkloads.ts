import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { managementKeys } from '@/lib/query-keys'
import { useAuthStore } from '@/store/authStore'
import { managementService } from '../api/managementService'
import { MANAGEMENT_WORKLOADS_VIEW } from '../constants/permissions'

export function useManagementWorkloads(enabled = true) {
  const canView = useAuthStore((state) => state.hasPermission(MANAGEMENT_WORKLOADS_VIEW))

  return useQuery({
    queryKey: managementKeys.workloads(),
    queryFn: () => managementService.getWorkloads(),
    enabled: enabled && canView,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}
