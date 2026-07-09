import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { shippingLineService } from '../api'
import { shippingLineKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { PaginationParams } from '@/types/api.type'
import type { CreateShippingLineInput, UpdateShippingLineInput } from '../types'

export function useShippingLines(params?: PaginationParams) {
  return useQuery({
    queryKey: shippingLineKeys.list(params),
    queryFn: () => shippingLineService.getAll(params),
  })
}

export function useShippingLine(id: number | undefined) {
  return useQuery({
    queryKey: shippingLineKeys.detail(id!),
    queryFn: () => shippingLineService.getById(id!),
    enabled: id !== undefined,
  })
}

export function useCreateShippingLine() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateShippingLineInput) => shippingLineService.create(data),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: shippingLineKeys.lists() })
      queryClient.setQueryData(shippingLineKeys.detail(record.id), record)
      toast.success('تم إضافة شركة الشحن بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل إضافة شركة الشحن'))
    },
  })
}

export function useUpdateShippingLine() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateShippingLineInput }) =>
      shippingLineService.update(id, data),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: shippingLineKeys.lists() })
      queryClient.setQueryData(shippingLineKeys.detail(record.id), record)
      toast.success('تم تحديث بيانات شركة الشحن')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل تحديث شركة الشحن'))
    },
  })
}

export function useDeleteShippingLine() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => shippingLineService.remove(id),
    onSuccess: (_void, deletedId) => {
      queryClient.invalidateQueries({ queryKey: shippingLineKeys.lists() })
      queryClient.removeQueries({ queryKey: shippingLineKeys.detail(deletedId) })
      toast.success('تم حذف شركة الشحن بنجاح')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل حذف شركة الشحن'))
    },
  })
}
