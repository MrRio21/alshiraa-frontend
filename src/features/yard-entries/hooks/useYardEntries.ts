import { invoiceKeys } from '@/features/accounting/hooks/useClientInvoices'
import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardEntryService } from '../api/yardEntryService'
import { yardEntryBatchService } from '../api/yardEntryBatchService'
import { yardEntryKeys, yardSlotKeys, yardExitKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import { parseBatchTopLevelErrors, type CreateYardEntryBatchInput } from '../types/yardEntryBatch.type'
import type {
  CreateYardEntryInput,
  UpdateYardEntryInput,
  YardEntryListParams,
} from '../types/yardEntry.type'
import { todayDateOnly } from '@/lib/businessTime'
import { t } from '@/i18n/t'

export function useYardEntries(params?: YardEntryListParams, enabled = true) {
  return useQuery({
    queryKey: yardEntryKeys.list(params as Record<string, unknown>),
    queryFn: () => yardEntryService.getAll(params as Record<string, unknown>),
    enabled,
    placeholderData: keepPreviousData,
  })
}

export function useYardEntry(id: number | undefined) {
  return useQuery({
    queryKey: yardEntryKeys.detail(id!),
    queryFn: () => yardEntryService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}

/** Under the lists key, so every saved or deleted entry refreshes it. */
export function useNextEntryNumber(enteredAt?: string, enabled = true) {
  const typed = enteredAt ? new Date(enteredAt) : new Date()
  const day = todayDateOnly(Number.isNaN(typed.getTime()) ? new Date() : typed)
  return useQuery({
    queryKey: [...yardEntryKeys.lists(), 'next-number', day],
    queryFn: () => yardEntryService.nextNumber(day),
    enabled,
    staleTime: 0,
  })
}

export function useCreateYardEntry() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateYardEntryInput) => yardEntryService.create(data),
    onSuccess: (newEntry) => {
      // a client may have joined the yards picker
      queryClient.invalidateQueries({ queryKey: ['resource-options', 'clients'] })
      queryClient.invalidateQueries({ queryKey: yardEntryKeys.lists() })
      queryClient.setQueryData(yardEntryKeys.detail(newEntry.id), newEntry)
      const yardId = newEntry.yard_id ?? newEntry.yard_slot?.yard_id ?? newEntry.yardSlot?.yard_id
      if (yardId) {
        queryClient.invalidateQueries({ queryKey: yardSlotKeys.all(yardId) })
      }
      toast.success(t('تم تسجيل الدخول بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('حدث خطأ أثناء تسجيل الدخول')))
    },
  })
}

export function useUpdateYardEntry() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateYardEntryInput }) =>
      yardEntryService.update(id, data),
    onSuccess: (updatedEntry) => {
      // a client may have joined the yards picker
      queryClient.invalidateQueries({ queryKey: ['resource-options', 'clients'] })
      queryClient.invalidateQueries({ queryKey: yardEntryKeys.lists() })
      queryClient.setQueryData(yardEntryKeys.detail(updatedEntry.id), updatedEntry)
      // the containers ready to invoice changed
      queryClient.invalidateQueries({ queryKey: invoiceKeys.all })
      queryClient.invalidateQueries({ queryKey: yardExitKeys.lists() })
      toast.success(t('تم تحديث السجل بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('حدث خطأ أثناء تحديث السجل')))
    },
  })
}

export function useDeleteYardEntry() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id }: { id: number; yardId?: number }) => yardEntryService.remove(id),
    onSuccess: (_void, { id: deletedId, yardId }) => {
      queryClient.invalidateQueries({ queryKey: yardEntryKeys.lists() })
      queryClient.removeQueries({ queryKey: yardEntryKeys.detail(deletedId) })
      if (yardId) {
        queryClient.invalidateQueries({ queryKey: yardSlotKeys.all(yardId) })
      }
      toast.success(t('تم حذف السجل بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل في حذف السجل')))
    },
  })
}

export function useCreateYardEntryBatch(yardId?: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateYardEntryBatchInput) => yardEntryBatchService.create(data),
    onSuccess: (createdEntries) => {
      // a client may have joined the yards picker
      queryClient.invalidateQueries({ queryKey: ['resource-options', 'clients'] })
      queryClient.invalidateQueries({ queryKey: yardEntryKeys.lists() })
      if (yardId) {
        queryClient.invalidateQueries({ queryKey: yardSlotKeys.all(yardId) })
      }
      toast.success(`تم تسجيل دخول الدفعة بنجاح — ${createdEntries.length} طلبية`)
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        const topLevel = parseBatchTopLevelErrors(fieldErrors)
        if (topLevel.length > 0) {
          toast.error(topLevel[0])
        }
        return
      }
      toast.error(getErrorMessage(error, t('حدث خطأ أثناء تسجيل دخول الدفعة')))
    },
  })
}
