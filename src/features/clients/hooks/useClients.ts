import { useQuery } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { clientService } from '../api/clientService'
import { clientKeys } from '@/lib/query-keys'
import type { ClientListParams } from '../types/client.type'

export function useClients(params?: ClientListParams) {
  return useQuery({
    queryKey: clientKeys.list(params),
    queryFn: () => clientService.getAll(params),
    placeholderData: keepPreviousData,
  })
}
