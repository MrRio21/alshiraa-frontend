import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { dailyUpdateService } from '../api/dailyUpdateService'
import { queryClient } from '@/lib/queryClient'
import { dailyUpdateKeys, shipmentKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'
import type { CreateDailyUpdatePayload } from '../types/dailyUpdate.type'
import { t } from '@/i18n/t'

export function useCreateDailyUpdate() {
  return useMutation({
    mutationFn: ({
      shipmentId,
      data,
    }: {
      shipmentId: number
      data: CreateDailyUpdatePayload
    }) => dailyUpdateService.create(shipmentId, data),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: dailyUpdateKeys.lists() })
      queryClient.invalidateQueries({ queryKey: dailyUpdateKeys.history(created.shipment_id) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(created.shipment_id) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.lists() })
      toast.success(t('تم إنشاء التحديث اليومي بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل إنشاء التحديث اليومي')))
    },
  })
}
