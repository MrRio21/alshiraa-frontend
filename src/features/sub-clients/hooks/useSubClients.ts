import { useQuery } from '@tanstack/react-query'
import { clientBranchService } from '@/features/client-branches/api/clientBranchService'
import { clientBranchKeys } from '@/lib/query-keys'

interface SubClientParams {
  client_id?: number
  page?: number
  per_page?: number
  search?: string
}

export function useSubClients(params?: SubClientParams) {
  const clientId = params?.client_id
  return useQuery({
    queryKey: clientBranchKeys.list(params),
    queryFn: () => clientBranchService.getAll(params),
    enabled: clientId !== undefined && clientId > 0,
  })
}
