import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { supplierService } from '../api'
import { supplierKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { PaginationParams } from '@/types/api.type'
import type { CreateSupplierInput, UpdateSupplierInput } from '../types'

export function useSuppliers(params?: PaginationParams) {
  return useQuery({
    queryKey: supplierKeys.list(params),
    queryFn: () => supplierService.getAll(params),
  })
}

export function useSupplier(id: number | undefined) {
  return useQuery({
    queryKey: supplierKeys.detail(id!),
    queryFn: () => supplierService.getById(id!),
    enabled: id !== undefined,
  })
}

export function useCreateSupplier() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateSupplierInput) => supplierService.create(data),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: supplierKeys.lists() })
      queryClient.setQueryData(supplierKeys.detail(record.id), record)
      toast.success('تم إضافة المورد بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل إضافة المورد'))
    },
  })
}

export function useUpdateSupplier() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateSupplierInput }) =>
      supplierService.update(id, data),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: supplierKeys.lists() })
      queryClient.setQueryData(supplierKeys.detail(record.id), record)
      toast.success('تم تحديث بيانات المورد')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل تحديث المورد'))
    },
  })
}

export function useDeleteSupplier() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => supplierService.remove(id),
    onSuccess: (_void, deletedId) => {
      queryClient.invalidateQueries({ queryKey: supplierKeys.lists() })
      queryClient.removeQueries({ queryKey: supplierKeys.detail(deletedId) })
      toast.success('تم حذف المورد بنجاح')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل حذف المورد'))
    },
  })
}
