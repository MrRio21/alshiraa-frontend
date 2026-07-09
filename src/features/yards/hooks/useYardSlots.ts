import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { yardSlotService } from '../api/yardSlotService'
import { yardSlotKeys } from '@/lib/query-keys'

export function useYardSlots(yardId: number, params?: Record<string, unknown>) {
  return useQuery({
    queryKey: yardSlotKeys.list(yardId, params),
    queryFn: () => yardSlotService.getAll(yardId, params),
    enabled: yardId > 0,
    placeholderData: keepPreviousData,
  })
}
