import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardEntryKeys, yardSlotKeys } from '@/lib/query-keys'
import { t } from '@/i18n/t'
import { yardMapService } from '../api/yardMapService'
import type { MoveYardEntryInput, YardZoneInput } from '../types/yardMap.type'

export function useYardMap(yardId: number) {
  return useQuery({
    queryKey: yardSlotKeys.map(yardId),
    queryFn: () => yardMapService.map(yardId),
    enabled: yardId > 0,
  })
}

export function useYardMapSearch(yardId: number, term: string, enabled: boolean) {
  return useQuery({
    queryKey: yardSlotKeys.mapSearch(yardId, term),
    queryFn: () => yardMapService.search(yardId, term),
    enabled,
    placeholderData: keepPreviousData,
  })
}

export function useYardZones(yardId: number) {
  return useQuery({
    queryKey: yardSlotKeys.zones(yardId),
    queryFn: () => yardMapService.zones(yardId),
    enabled: yardId > 0,
  })
}

/** Zones, the map and the slot lists all describe the same places. */
function useRefreshPlaces(yardId: number) {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: yardSlotKeys.all(yardId) })
}

export function useSaveYardZone(yardId: number) {
  const refresh = useRefreshPlaces(yardId)
  return useMutation({
    mutationFn: ({ id, data }: { id?: number; data: YardZoneInput }) =>
      id ? yardMapService.updateZone(yardId, id, data) : yardMapService.createZone(yardId, data),
    onSuccess: (_zone, { id }) => {
      void refresh()
      toast.success(id ? t('تم حفظ المنطقة') : t('تم إنشاء المنطقة ومواقعها'))
    },
  })
}

export function useDeleteYardZone(yardId: number) {
  const refresh = useRefreshPlaces(yardId)
  return useMutation({
    mutationFn: (id: number) => yardMapService.removeZone(yardId, id),
    onSuccess: () => {
      void refresh()
      toast.success(t('تم حذف المنطقة'))
    },
  })
}

export function useMoveYardEntry(yardId: number) {
  const refresh = useRefreshPlaces(yardId)
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ entryId, data }: { entryId: number; data: MoveYardEntryInput }) =>
      yardMapService.moveEntry(entryId, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: yardEntryKeys.all })
      toast.success(t('تم النقل إلى المكان الجديد'))
    },
    // Also after a refusal: someone else may have changed the map meanwhile.
    onSettled: () => void refresh(),
  })
}
