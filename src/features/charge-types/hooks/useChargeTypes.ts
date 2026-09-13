import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { chargeTypeService } from '../api/chargeTypeService'
import { chargeTypeKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type {
  ChargeTypeListParams,
  CreateChargeTypeInput,
  UpdateChargeTypeInput,
} from '../types/chargeType.type'
import { t } from '@/i18n/t'

export function useChargeTypes(params?: ChargeTypeListParams) {
  return useQuery({
    queryKey: chargeTypeKeys.list(params),
    queryFn: () => chargeTypeService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

export function useChargeType(id: number | undefined) {
  return useQuery({
    queryKey: chargeTypeKeys.detail(id!),
    queryFn: () => chargeTypeService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}

export function useCreateChargeType() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateChargeTypeInput) => chargeTypeService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: chargeTypeKeys.lists() })
      toast.success(t('تم إضافة نوع الرسوم بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل إضافة نوع الرسوم')))
    },
  })
}

export function useUpdateChargeType() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateChargeTypeInput }) =>
      chargeTypeService.update(id, data),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: chargeTypeKeys.lists() })
      queryClient.setQueryData(chargeTypeKeys.detail(record.id), record)
      toast.success(t('تم تحديث نوع الرسوم بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل تحديث نوع الرسوم')))
    },
  })
}

export function useDeleteChargeType() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => chargeTypeService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: chargeTypeKeys.lists() })
      toast.success(t('تم حذف نوع الرسوم بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف نوع الرسوم')))
    },
  })
}
