import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardSlotService } from '../api/yardSlotService'
import { yardSlotKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { CreateYardSlotInput, UpdateYardSlotInput } from '../types/yardSlot.type'

export function useYardSlots(yardId: number, params?: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: yardSlotKeys.list(yardId, params),
    queryFn: () => yardSlotService.getAll(yardId, params),
    enabled: enabled && yardId > 0,
    placeholderData: keepPreviousData,
  })
}

export function useCreateYardSlot(yardId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateYardSlotInput) => yardSlotService.create(yardId, data),
    onSuccess: (newSlot) => {
      queryClient.invalidateQueries({ queryKey: yardSlotKeys.lists(yardId) })
      queryClient.setQueryData(yardSlotKeys.detail(yardId, newSlot.id), newSlot)
      toast.success('تم إضافة الموقع بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'حدث خطأ أثناء حفظ الموقع'))
    },
  })
}

export function useUpdateYardSlot(yardId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateYardSlotInput }) =>
      yardSlotService.update(yardId, id, data),
    onSuccess: (updatedSlot) => {
      queryClient.invalidateQueries({ queryKey: yardSlotKeys.lists(yardId) })
      queryClient.setQueryData(yardSlotKeys.detail(yardId, updatedSlot.id), updatedSlot)
      toast.success('تم تحديث الموقع بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'حدث خطأ أثناء تحديث الموقع'))
    },
  })
}

export function useDeleteYardSlot(yardId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => yardSlotService.remove(yardId, id),
    onSuccess: (_void, deletedId) => {
      queryClient.invalidateQueries({ queryKey: yardSlotKeys.lists(yardId) })
      queryClient.removeQueries({ queryKey: yardSlotKeys.detail(yardId, deletedId) })
      toast.success('تم حذف الموقع بنجاح')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل في حذف الموقع'))
    },
  })
}
