import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardEntryChargeService, type AddYardEntryChargeInput } from '../api/yardEntryChargeService'
import { yardEntryChargeKeys, yardEntryKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { t } from '@/i18n/t'

function showError(error: unknown) {
  const fieldErrors = getValidationErrors(error)
  if (fieldErrors) {
    toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
    return
  }
  toast.error(getErrorMessage(error, t('تعذر حفظ الخدمة')))
}

export function useYardEntryCharges(entryId: number) {
  return useQuery({
    queryKey: yardEntryChargeKeys.all(entryId),
    queryFn: () => yardEntryChargeService.list(entryId),
    enabled: entryId > 0,
  })
}

function useInvalidate(entryId: number) {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: yardEntryChargeKeys.all(entryId) })
    queryClient.invalidateQueries({ queryKey: yardEntryKeys.detail(entryId) })
  }
}

export function useAddYardEntryCharge(entryId: number) {
  const invalidate = useInvalidate(entryId)
  return useMutation({
    mutationFn: (data: AddYardEntryChargeInput) => yardEntryChargeService.add(entryId, data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تمت إضافة الخدمة إلى الإدخال'))
    },
    onError: showError,
  })
}

export function useUpdateYardEntryCharge(entryId: number) {
  const invalidate = useInvalidate(entryId)
  return useMutation({
    mutationFn: ({ chargeId, quantity, reason }: { chargeId: number; quantity: number; reason?: string }) =>
      yardEntryChargeService.update(entryId, chargeId, { quantity, ...(reason && { correction_reason: reason }) }),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم تحديث الكمية'))
    },
    onError: showError,
  })
}

export function useRemoveYardEntryCharge(entryId: number) {
  const invalidate = useInvalidate(entryId)
  return useMutation({
    mutationFn: ({ chargeId, reason }: { chargeId: number; reason: string }) => yardEntryChargeService.remove(entryId, chargeId, reason),
    onSuccess: () => {
      invalidate()
      toast.success(t('تمت إزالة الخدمة'))
    },
    onError: showError,
  })
}
