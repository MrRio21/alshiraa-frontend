import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { dailyUpdateService } from '../api/dailyUpdateService'
import { queryClient } from '@/lib/queryClient'
import { dailyUpdateKeys, shipmentKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'
import type { UpdateDailyUpdatePayload } from '../types/dailyUpdate.type'
import { t } from '@/i18n/t'

export function useUpdateDailyUpdate() {
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateDailyUpdatePayload }) =>
      dailyUpdateService.update(id, data),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: dailyUpdateKeys.lists() })
      queryClient.invalidateQueries({ queryKey: dailyUpdateKeys.detail(updated.id) })
      queryClient.invalidateQueries({ queryKey: dailyUpdateKeys.history(updated.shipment_id) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(updated.shipment_id) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.lists() })
      toast.success(t('تم تحديث التحديث اليومي بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل تحديث التحديث اليومي')))
    },
  })
}
