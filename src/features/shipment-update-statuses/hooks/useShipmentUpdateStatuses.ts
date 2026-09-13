import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { shipmentUpdateStatusService } from '../api/shipmentUpdateStatusService'
import { shipmentUpdateStatusKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type {
  ShipmentUpdateStatusListParams,
  CreateShipmentUpdateStatusInput,
  UpdateShipmentUpdateStatusInput,
} from '../types/shipmentUpdateStatus.type'
import { t } from '@/i18n/t'

export function useShipmentUpdateStatuses(params?: ShipmentUpdateStatusListParams) {
  return useQuery({
    queryKey: shipmentUpdateStatusKeys.list(params),
    queryFn: () => shipmentUpdateStatusService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

export function useShipmentUpdateStatus(id: number | undefined) {
  return useQuery({
    queryKey: shipmentUpdateStatusKeys.detail(id!),
    queryFn: () => shipmentUpdateStatusService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}

export function useCreateShipmentUpdateStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateShipmentUpdateStatusInput) =>
      shipmentUpdateStatusService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentUpdateStatusKeys.lists() })
      toast.success(t('تم إضافة حالة التحديث بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل إضافة حالة التحديث')))
    },
  })
}

export function useUpdateShipmentUpdateStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateShipmentUpdateStatusInput }) =>
      shipmentUpdateStatusService.update(id, data),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: shipmentUpdateStatusKeys.lists() })
      queryClient.setQueryData(shipmentUpdateStatusKeys.detail(record.id), record)
      toast.success(t('تم تحديث حالة التحديث بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل تحديث حالة التحديث')))
    },
  })
}

export function useDeleteShipmentUpdateStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => shipmentUpdateStatusService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentUpdateStatusKeys.lists() })
      toast.success(t('تم حذف حالة التحديث بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف حالة التحديث')))
    },
  })
}
