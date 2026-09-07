import { keepPreviousData, useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { managementKeys } from '@/lib/query-keys'
import { useAuthStore } from '@/store/authStore'
import { managementService } from '../api/managementService'
import { MANAGEMENT_AUDIT_VIEW } from '../constants/permissions'
import type { AuditListParams } from '../types/audit.type'

export function useManagementAuditLogs(params?: AuditListParams, enabled = true) {
  const canView = useAuthStore((state) => state.hasPermission(MANAGEMENT_AUDIT_VIEW))

  return useQuery({
    queryKey: managementKeys.auditLogs(params),
    queryFn: () => managementService.getAuditLogs(params),
    enabled: enabled && canView,
    placeholderData: keepPreviousData,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}
