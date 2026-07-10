import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardEntryBatchService } from '../api/yardEntryBatchService'
import { yardEntryKeys, yardSlotKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import { parseBatchTopLevelErrors, type CreateYardEntryBatchInput } from '../types/yardEntryBatch.type'

export function useCreateYardEntryBatch(yardId?: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateYardEntryBatchInput) => yardEntryBatchService.create(data),
    onSuccess: (createdEntries) => {
      queryClient.invalidateQueries({ queryKey: yardEntryKeys.lists() })
      if (yardId) {
        queryClient.invalidateQueries({ queryKey: yardSlotKeys.lists(yardId) })
      }
      toast.success(`تم تسجيل دخول الدفعة بنجاح — ${createdEntries.length} طلبية`)
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        // entries.{index}.field errors are rendered inline next to each row by the caller.
        const topLevel = parseBatchTopLevelErrors(fieldErrors)
        if (topLevel.length > 0) {
          toast.error(topLevel[0])
        }
        return
      }
      toast.error(getErrorMessage(error, 'حدث خطأ أثناء تسجيل دخول الدفعة'))
    },
  })
}
