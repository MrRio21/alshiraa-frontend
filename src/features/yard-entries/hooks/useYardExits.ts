import { invoiceKeys } from '@/features/accounting/hooks/useClientInvoices'
import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardExitService } from '../api/yardExitService'
import { yardEntryKeys, yardExitKeys, yardSlotKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { CreateYardExitInput, UpdateYardExitInput, YardExitDriver } from '../types/yardExit.type'
import { t } from '@/i18n/t'

export function useYardExits(params?: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: yardExitKeys.list(params),
    queryFn: () => yardExitService.getAll(params),
    enabled,
    placeholderData: keepPreviousData,
  })
}

export function useYardExit(entryId: number | undefined) {
  return useQuery({
    queryKey: yardExitKeys.detail(entryId!),
    queryFn: () => yardExitService.getByEntryId(entryId!),
    enabled: entryId !== undefined && entryId > 0,
    retry: false,
  })
}

export function useCreateYardExit(entryId: number, yardId?: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateYardExitInput) => yardExitService.create(entryId, data),
    onSuccess: (newExit) => {
      queryClient.invalidateQueries({ queryKey: yardExitKeys.lists() })
      // the containers ready to invoice changed
      queryClient.invalidateQueries({ queryKey: invoiceKeys.all })
      queryClient.setQueryData(yardExitKeys.detail(entryId), newExit)
      queryClient.invalidateQueries({ queryKey: yardEntryKeys.detail(entryId) })
      queryClient.invalidateQueries({ queryKey: yardEntryKeys.lists() })
      if (yardId) {
        queryClient.invalidateQueries({ queryKey: yardSlotKeys.all(yardId) })
      }
      toast.success(
        newExit.state === 'awaiting_payment'
          ? t('تم تسجيل الخروج. الحاوية تنتظر في مكانها حتى السداد.')
          : newExit.state === 'awaiting_invoice'
            ? t('تم تسجيل الخروج. الحاوية تنتظر في مكانها حتى إصدار الفاتورة.')
            : t('تم تسجيل الخروج بنجاح')
      )
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      const message = fieldErrors && Object.values(fieldErrors).flat()[0]
      toast.error(message ?? getErrorMessage(error, t('حدث خطأ أثناء تسجيل الخروج')))
    },
  })
}

export function useUpdateYardExit(entryId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: UpdateYardExitInput) => yardExitService.update(entryId, data),
    onSuccess: (updatedExit) => {
      queryClient.setQueryData(yardExitKeys.detail(entryId), updatedExit)
      queryClient.invalidateQueries({ queryKey: yardExitKeys.lists() })
      // the containers ready to invoice changed
      queryClient.invalidateQueries({ queryKey: invoiceKeys.all })
      queryClient.invalidateQueries({ queryKey: yardEntryKeys.detail(entryId) })
      queryClient.invalidateQueries({ queryKey: yardEntryKeys.lists() })
      toast.success(t('تم تحديث بيانات الخروج بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('حدث خطأ أثناء تحديث بيانات الخروج')))
    },
  })
}

export function useReleaseYardExit(entryId: number, yardId?: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ reason }: { reason?: string }) => yardExitService.release(entryId, reason),
    onSuccess: () => {
      toast.success(t('تم تأكيد خروج الحاوية'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      toast.error((fieldErrors && Object.values(fieldErrors).flat()[0]) ?? getErrorMessage(error, t('تعذر تأكيد الخروج')))
    },
    // Also after a refusal: the invoice may have been cancelled meanwhile, or the amount grown.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: yardExitKeys.all })
      void queryClient.invalidateQueries({ queryKey: yardEntryKeys.all })
      void queryClient.invalidateQueries({ queryKey: invoiceKeys.all })
      if (yardId) void queryClient.invalidateQueries({ queryKey: yardSlotKeys.all(yardId) })
    },
  })
}

export function useSetExitDriver(entryId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (driver: YardExitDriver) => yardExitService.setDriver(entryId, driver),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: yardExitKeys.all })
      void queryClient.invalidateQueries({ queryKey: yardEntryKeys.detail(entryId) })
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      toast.error((fieldErrors && Object.values(fieldErrors).flat()[0]) ?? getErrorMessage(error, t('تعذر حفظ بيانات السائق')))
    },
  })
}

export function useDeleteYardExit(entryId: number, yardId?: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => yardExitService.remove(entryId),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: yardExitKeys.detail(entryId) })
      queryClient.invalidateQueries({ queryKey: yardExitKeys.lists() })
      // the containers ready to invoice changed
      queryClient.invalidateQueries({ queryKey: invoiceKeys.all })
      queryClient.invalidateQueries({ queryKey: yardEntryKeys.detail(entryId) })
      queryClient.invalidateQueries({ queryKey: yardEntryKeys.lists() })
      if (yardId) {
        queryClient.invalidateQueries({ queryKey: yardSlotKeys.all(yardId) })
      }
      toast.success(t('تم إلغاء الخروج — السجل عاد إلى "داخل الساحة"'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل في إلغاء الخروج')))
    },
  })
}
