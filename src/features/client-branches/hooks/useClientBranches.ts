import { useQuery } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { clientBranchService } from '../api/clientBranchService'
import { clientBranchKeys } from '@/lib/query-keys'
import type { PaginationParams } from '@/types/api.type'

export function useClientBranches(params?: PaginationParams) {
  return useQuery({
    queryKey: clientBranchKeys.list(params),
    queryFn: () => clientBranchService.getAll(params),
    placeholderData: keepPreviousData,
  })
}
