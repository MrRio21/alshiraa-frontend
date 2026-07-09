import { useQuery } from '@tanstack/react-query'
import { yardExitService } from '../api/yardExitService'
import { yardExitKeys } from '@/lib/query-keys'

export function useYardExit(entryId: number | undefined) {
  return useQuery({
    queryKey: yardExitKeys.detail(entryId!),
    queryFn: () => yardExitService.getByEntryId(entryId!),
    enabled: entryId !== undefined && entryId > 0,
    retry: false,
  })
}
