import { useQuery } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { dailyUpdateService } from '../api/dailyUpdateService'
import { dailyUpdateKeys } from '@/lib/query-keys'
import type { DailyUpdateListParams } from '../types/dailyUpdate.type'

export function useDailyUpdates(params?: DailyUpdateListParams) {
  return useQuery({
    queryKey: dailyUpdateKeys.list(params),
    queryFn: () => dailyUpdateService.list(params),
    placeholderData: keepPreviousData,
  })
}

export function useDailyUpdate(id: number | undefined) {
  return useQuery({
    queryKey: dailyUpdateKeys.detail(id!),
    queryFn: () => dailyUpdateService.show(id!),
    enabled: id !== undefined && id > 0,
  })
}

export function useShipmentDailyUpdateHistory(
  shipmentId: number | undefined,
  options?: { enabled?: boolean; skipGlobalErrorHandler?: boolean }
) {
  return useQuery({
    queryKey: dailyUpdateKeys.history(shipmentId!),
    queryFn: () =>
      dailyUpdateService.history(shipmentId!, {
        skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
      }),
    enabled: shipmentId !== undefined && shipmentId > 0 && (options?.enabled ?? true),
    retry: options?.skipGlobalErrorHandler ? false : undefined,
  })
}
