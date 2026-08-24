import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { documentTypeService } from '../api/documentTypeService'
import { documentTypeKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type {
  DocumentTypeListParams,
  CreateDocumentTypeInput,
  UpdateDocumentTypeInput,
} from '../types/documentType.type'

export function useDocumentTypes(params?: DocumentTypeListParams) {
  return useQuery({
    queryKey: documentTypeKeys.list(params),
    queryFn: () => documentTypeService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

export function useDocumentType(id: number | undefined) {
  return useQuery({
    queryKey: documentTypeKeys.detail(id!),
    queryFn: () => documentTypeService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}

export function useCreateDocumentType() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateDocumentTypeInput) => documentTypeService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: documentTypeKeys.lists() })
      toast.success('تم إضافة نوع المستند بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل إضافة نوع المستند'))
    },
  })
}

export function useUpdateDocumentType() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateDocumentTypeInput }) =>
      documentTypeService.update(id, data),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: documentTypeKeys.lists() })
      queryClient.setQueryData(documentTypeKeys.detail(record.id), record)
      toast.success('تم تحديث نوع المستند بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل تحديث نوع المستند'))
    },
  })
}

export function useDeleteDocumentType() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => documentTypeService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: documentTypeKeys.lists() })
      toast.success('تم حذف نوع المستند بنجاح')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل حذف نوع المستند'))
    },
  })
}
