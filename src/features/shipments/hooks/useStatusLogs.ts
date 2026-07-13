import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { statusLogsApi } from '../api/statusLogs.api'
import { shipmentKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { CreateStatusLogInput } from '../types/shipment.type'

export function useStatusLogs(shipmentId: number | undefined) {
  return useQuery({
    queryKey: shipmentKeys.statusLogs(shipmentId!),
    queryFn: () => statusLogsApi.getAll(shipmentId!),
    enabled: !!shipmentId && shipmentId > 0,
    refetchOnMount: 'always',
  })
}

export function useAddStatusLog(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateStatusLogInput) => statusLogsApi.create(shipmentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.statusLogs(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(shipmentId) })
      toast.success('تم تسجيل الحالة بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل تسجيل الحالة'))
    },
  })
}
