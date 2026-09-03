import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { financeAccountKeys } from '@/lib/query-keys'
import { useAuthStore } from '@/store/authStore'
import { accountChartService } from '../api/accountChartService'
import { FINANCE_PERMISSIONS } from '../constants/finance.constants'

export function useAccountsChart(enabled = true) {
  const canIndex = useAuthStore((state) =>
    state.hasPermission(FINANCE_PERMISSIONS.accountsChartIndex)
  )
  return useQuery({
    queryKey: financeAccountKeys.tree(),
    queryFn: () => accountChartService.tree(),
    enabled: enabled && canIndex,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}
