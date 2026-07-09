import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { attachmentNameService } from '../api/attachmentNameService'
import { attachmentNameKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { PaginationParams } from '@/types/api.type'
import type { CreateAttachmentNameInput, UpdateAttachmentNameInput } from '../types/attachmentName.type'

export function useAttachmentNames(params?: PaginationParams) {
  return useQuery({
    queryKey: attachmentNameKeys.list(params),
    queryFn: () => attachmentNameService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

export function useAttachmentName(id: number | undefined) {
  return useQuery({
    queryKey: attachmentNameKeys.detail(id!),
    queryFn: () => attachmentNameService.getById(id!),
    enabled: id !== undefined,
  })
}

export function useCreateAttachmentName() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateAttachmentNameInput) => attachmentNameService.create(data),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: attachmentNameKeys.lists() })
      queryClient.setQueryData(attachmentNameKeys.detail(record.id), record)
      toast.success('تم إضافة نوع المرفق بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل إضافة نوع المرفق'))
    },
  })
}

export function useUpdateAttachmentName() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateAttachmentNameInput }) =>
      attachmentNameService.update(id, data),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: attachmentNameKeys.lists() })
      queryClient.setQueryData(attachmentNameKeys.detail(record.id), record)
      toast.success('تم تحديث نوع المرفق')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل تحديث نوع المرفق'))
    },
  })
}

export function useDeleteAttachmentName() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => attachmentNameService.remove(id),
    onSuccess: (_void, deletedId) => {
      queryClient.invalidateQueries({ queryKey: attachmentNameKeys.lists() })
      queryClient.removeQueries({ queryKey: attachmentNameKeys.detail(deletedId) })
      toast.success('تم حذف نوع المرفق بنجاح')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل حذف نوع المرفق'))
    },
  })
}
