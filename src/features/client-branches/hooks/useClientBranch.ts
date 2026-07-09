import { useQuery } from '@tanstack/react-query'
import { clientBranchService } from '../api/clientBranchService'
import { clientBranchKeys } from '@/lib/query-keys'

export function useClientBranch(id: number | undefined) {
  return useQuery({
    queryKey: clientBranchKeys.detail(id!),
    queryFn: () => clientBranchService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}
