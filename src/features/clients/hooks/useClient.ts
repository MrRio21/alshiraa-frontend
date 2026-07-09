import { useQuery } from '@tanstack/react-query'
import { clientService } from '../api/clientService'
import { clientKeys } from '@/lib/query-keys'

export function useClient(id: number | undefined) {
  return useQuery({
    queryKey: clientKeys.detail(id!),
    queryFn: () => clientService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}
