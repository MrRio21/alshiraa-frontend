import { useQuery } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { clientBranchService } from '../api/clientBranchService'
import { clientBranchKeys } from '@/lib/query-keys'
import type { SubClientListParams } from '../types/clientBranch.type'

export function useClientBranches(params?: SubClientListParams) {
  return useQuery({
    queryKey: clientBranchKeys.list(params),
    queryFn: () => clientBranchService.getAll(params),
    placeholderData: keepPreviousData,
  })
}
