import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardSlotService } from '../api/yardSlotService'
import { yardSlotKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { CreateYardSlotInput, UpdateYardSlotInput } from '../types/yardSlot.type'
import { t } from '@/i18n/t'

export function useYardSlots(yardId: number, params?: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: yardSlotKeys.list(yardId, params),
    queryFn: () => yardSlotService.getAll(yardId, params),
    enabled: enabled && yardId > 0,
    placeholderData: keepPreviousData,
  })
}

export function useYardSlot(yardId: number, id: number) {
  return useQuery({
    queryKey: yardSlotKeys.detail(yardId, id),
    queryFn: () => yardSlotService.getById(yardId, id),
  })
}

export function useCreateYardSlot(yardId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateYardSlotInput) => yardSlotService.create(yardId, data),
    onSuccess: (newSlot) => {
      queryClient.invalidateQueries({ queryKey: yardSlotKeys.all(yardId) })
      queryClient.setQueryData(yardSlotKeys.detail(yardId, newSlot.id), newSlot)
      toast.success(t('تم إضافة الموقع بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('حدث خطأ أثناء حفظ الموقع')))
    },
  })
}

export function useUpdateYardSlot(yardId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateYardSlotInput }) =>
      yardSlotService.update(yardId, id, data),
    onSuccess: (updatedSlot) => {
      queryClient.invalidateQueries({ queryKey: yardSlotKeys.all(yardId) })
      queryClient.setQueryData(yardSlotKeys.detail(yardId, updatedSlot.id), updatedSlot)
      toast.success(t('تم تحديث الموقع بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('حدث خطأ أثناء تحديث الموقع')))
    },
  })
}

export function useDeleteYardSlot(yardId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => yardSlotService.remove(yardId, id),
    onSuccess: (_void, deletedId) => {
      queryClient.invalidateQueries({ queryKey: yardSlotKeys.all(yardId) })
      queryClient.removeQueries({ queryKey: yardSlotKeys.detail(yardId, deletedId) })
      toast.success(t('تم حذف الموقع بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل في حذف الموقع')))
    },
  })
}
