import { keepPreviousData, useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { managementKeys } from '@/lib/query-keys'
import { useAuthStore } from '@/store/authStore'
import { managementService } from '../api/managementService'
import { MANAGEMENT_EXCEPTIONS_VIEW } from '../constants/permissions'
import type { ExceptionListParams } from '../types/management.type'

export function useManagementExceptions(params?: ExceptionListParams, enabled = true) {
  const canView = useAuthStore((state) => state.hasPermission(MANAGEMENT_EXCEPTIONS_VIEW))

  return useQuery({
    queryKey: managementKeys.exceptions(params),
    queryFn: () => managementService.getExceptions(params),
    enabled: enabled && canView,
    placeholderData: keepPreviousData,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}
