import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { freightForwarderService } from '../api'
import { freightForwarderKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { PaginationParams } from '@/types/api.type'
import type { CreateFreightForwarderInput, UpdateFreightForwarderInput } from '../types'

export function useFreightForwarders(params?: PaginationParams) {
  return useQuery({
    queryKey: freightForwarderKeys.list(params),
    queryFn: () => freightForwarderService.getAll(params),
  })
}

export function useFreightForwarder(id: number | undefined) {
  return useQuery({
    queryKey: freightForwarderKeys.detail(id!),
    queryFn: () => freightForwarderService.getById(id!),
    enabled: id !== undefined,
  })
}

export function useCreateFreightForwarder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateFreightForwarderInput) => freightForwarderService.create(data),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: freightForwarderKeys.lists() })
      queryClient.setQueryData(freightForwarderKeys.detail(record.id), record)
      toast.success('تم إضافة وكيل الشحن بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل إضافة وكيل الشحن'))
    },
  })
}

export function useUpdateFreightForwarder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateFreightForwarderInput }) =>
      freightForwarderService.update(id, data),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: freightForwarderKeys.lists() })
      queryClient.setQueryData(freightForwarderKeys.detail(record.id), record)
      toast.success('تم تحديث بيانات وكيل الشحن')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل تحديث وكيل الشحن'))
    },
  })
}

export function useDeleteFreightForwarder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => freightForwarderService.remove(id),
    onSuccess: (_void, deletedId) => {
      queryClient.invalidateQueries({ queryKey: freightForwarderKeys.lists() })
      queryClient.removeQueries({ queryKey: freightForwarderKeys.detail(deletedId) })
      toast.success('تم حذف وكيل الشحن بنجاح')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل حذف وكيل الشحن'))
    },
  })
}
