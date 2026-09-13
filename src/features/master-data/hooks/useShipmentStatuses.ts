import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { shipmentStatusService } from '../api'
import { shipmentStatusKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { PaginationParams } from '@/types/api.type'
import type { CreateShipmentStatusInput, UpdateShipmentStatusInput } from '../types'
import { t } from '@/i18n/t'

export function useShipmentStatuses(params?: PaginationParams) {
  return useQuery({
    queryKey: shipmentStatusKeys.list(params),
    queryFn: () => shipmentStatusService.getAll(params),
  })
}

export function useShipmentStatus(id: number | undefined) {
  return useQuery({
    queryKey: shipmentStatusKeys.detail(id!),
    queryFn: () => shipmentStatusService.getById(id!),
    enabled: id !== undefined,
  })
}

export function useCreateShipmentStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateShipmentStatusInput) => shipmentStatusService.create(data),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: shipmentStatusKeys.lists() })
      queryClient.setQueryData(shipmentStatusKeys.detail(record.id), record)
      toast.success(t('تم إضافة حالة الشحنة بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل إضافة حالة الشحنة')))
    },
  })
}

export function useUpdateShipmentStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateShipmentStatusInput }) =>
      shipmentStatusService.update(id, data),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: shipmentStatusKeys.lists() })
      queryClient.setQueryData(shipmentStatusKeys.detail(record.id), record)
      toast.success(t('تم تحديث حالة الشحنة'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل تحديث حالة الشحنة')))
    },
  })
}

export function useDeleteShipmentStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => shipmentStatusService.remove(id),
    onSuccess: (_void, deletedId) => {
      queryClient.invalidateQueries({ queryKey: shipmentStatusKeys.lists() })
      queryClient.removeQueries({ queryKey: shipmentStatusKeys.detail(deletedId) })
      toast.success(t('تم حذف حالة الشحنة بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف حالة الشحنة')))
    },
  })
}
