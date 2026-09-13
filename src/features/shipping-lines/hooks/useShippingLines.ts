import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { shippingLineService } from '../api/shippingLineService'
import { shippingLineKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type {
  ShippingLineListParams,
  CreateShippingLineInput,
  UpdateShippingLineInput,
} from '../types/shippingLine.type'
import { t } from '@/i18n/t'

export function useShippingLines(params?: ShippingLineListParams) {
  return useQuery({
    queryKey: shippingLineKeys.list(params),
    queryFn: () => shippingLineService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

export function useShippingLine(id: number | undefined) {
  return useQuery({
    queryKey: shippingLineKeys.detail(id!),
    queryFn: () => shippingLineService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}

export function useCreateShippingLine() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateShippingLineInput) => shippingLineService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shippingLineKeys.lists() })
      toast.success(t('تم إضافة خط الشحن بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل إضافة خط الشحن')))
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
      toast.success(t('تم تحديث خط الشحن بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل تحديث خط الشحن')))
    },
  })
}

export function useDeleteShippingLine() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => shippingLineService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shippingLineKeys.lists() })
      toast.success(t('تم حذف خط الشحن بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف خط الشحن')))
    },
  })
}
