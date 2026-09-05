import { keepPreviousData, useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { clientLedgerKeys } from '@/lib/query-keys'
import { useAuthStore } from '@/store/authStore'
import { clientLedgerService } from '../api/clientLedgerService'
import { FINANCE_PERMISSIONS } from '../constants/finance.constants'
import type { ClientLedgerListParams } from '../types/clientLedger.type'

export function useClientLedger(
  clientId: number | undefined,
  params?: ClientLedgerListParams,
  enabled = true
) {
  const canIndex = useAuthStore((state) => state.hasPermission(FINANCE_PERMISSIONS.ledgersIndex))
  return useQuery({
    queryKey: clientLedgerKeys.list(clientId ?? 0, params),
    queryFn: () => clientLedgerService.list(clientId!, params, { skipGlobalErrorHandler: true }),
    enabled: enabled && canIndex && clientId != null && clientId > 0,
    placeholderData: keepPreviousData,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}

export function useClientFinanceSummary(clientId: number | undefined, enabled = true) {
  const canShow = useAuthStore((state) => state.hasPermission(FINANCE_PERMISSIONS.ledgersShow))
  return useQuery({
    queryKey: clientLedgerKeys.summary(clientId ?? 0),
    queryFn: () => clientLedgerService.summary(clientId!),
    enabled: enabled && canShow && clientId != null && clientId > 0,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}
