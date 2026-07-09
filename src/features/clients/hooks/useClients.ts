import { useQuery } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { clientService } from '../api/clientService'
import { clientKeys } from '@/lib/query-keys'
import type { PaginationParams } from '@/types/api.type'

export function useClients(params?: PaginationParams) {
  return useQuery({
    queryKey: clientKeys.list(params),
    queryFn: () => clientService.getAll(params),
    placeholderData: keepPreviousData,
  })
}
