import { useQuery } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import axios from 'axios'
import { clientService } from '../api/clientService'
import { clientKeys } from '@/lib/query-keys'
import type { ClientListParams } from '../types/client.type'

export function useClients(
  params?: ClientListParams,
  options?: { skipGlobalErrorHandler?: boolean; enabled?: boolean }
) {
  return useQuery({
    queryKey: clientKeys.list(params),
    queryFn: () =>
      clientService.getAll(params, { skipGlobalErrorHandler: options?.skipGlobalErrorHandler }),
    placeholderData: keepPreviousData,
    enabled: options?.enabled ?? true,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}
