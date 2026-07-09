import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { portService } from '../api'
import { portKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { PaginationParams } from '@/types/api.type'
import type { CreatePortInput, UpdatePortInput } from '../types'

export function usePorts(params?: PaginationParams) {
  return useQuery({
    queryKey: portKeys.list(params),
    queryFn: () => portService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

export function usePort(id: number | undefined) {
  return useQuery({
    queryKey: portKeys.detail(id!),
    queryFn: () => portService.getById(id!),
    enabled: id !== undefined,
  })
}

export function useCreatePort() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreatePortInput) => portService.create(data),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: portKeys.lists() })
      queryClient.setQueryData(portKeys.detail(record.id), record)
      toast.success('تم إضافة الميناء بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل إضافة الميناء'))
    },
  })
}

export function useUpdatePort() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdatePortInput }) =>
      portService.update(id, data),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: portKeys.lists() })
      queryClient.setQueryData(portKeys.detail(record.id), record)
      toast.success('تم تحديث بيانات الميناء')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل تحديث الميناء'))
    },
  })
}

export function useDeletePort() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => portService.remove(id),
    onSuccess: (_void, deletedId) => {
      queryClient.invalidateQueries({ queryKey: portKeys.lists() })
      queryClient.removeQueries({ queryKey: portKeys.detail(deletedId) })
      toast.success('تم حذف الميناء بنجاح')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل حذف الميناء'))
    },
  })
}
