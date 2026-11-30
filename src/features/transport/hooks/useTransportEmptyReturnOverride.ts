import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getErrorMessage, getValidationErrors, isGloballyHandledHttpError } from '@/lib/axios'
import { transportOrderKeys } from '@/lib/query-keys'
import { transportOrderService } from '../api/transportOrderService'
import type { TransportOrderBillingReadiness } from '../types/transportOrder.type'
import { t } from '@/i18n/t'

function shouldSkipToast(error: unknown): boolean {
  return (
    isGloballyHandledHttpError(error, 403) ||
    isGloballyHandledHttpError(error, 409) ||
    getValidationErrors(error) !== null
  )
}

/** The call answers with the new readiness; the order screens refresh around it. */
function storeReadiness(
  queryClient: ReturnType<typeof useQueryClient>,
  orderId: number,
  readiness: TransportOrderBillingReadiness
) {
  queryClient.setQueryData(transportOrderKeys.billingReadiness(orderId), readiness)
  queryClient.invalidateQueries({ queryKey: transportOrderKeys.detail(orderId) })
  queryClient.invalidateQueries({ queryKey: transportOrderKeys.lists() })
}

/** A manager lets the order be invoiced before its empties are complete. */
export function useOverrideTransportEmptyReturns() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) =>
      transportOrderService.overrideEmptyReturns(id, reason),
    onSuccess: (readiness, { id }) => {
      storeReadiness(queryClient, id, readiness)
      toast.success(t('تم تجاوز شرط الفوارغ للفوترة'))
    },
    onError: (error: unknown) => {
      if (shouldSkipToast(error)) return
      toast.error(getErrorMessage(error, t('تعذر تجاوز شرط الفوارغ')))
    },
  })
}

export function useRevokeTransportEmptyReturnOverride() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => transportOrderService.revokeEmptyReturnOverride(id),
    onSuccess: (readiness, id) => {
      storeReadiness(queryClient, id, readiness)
      toast.success(t('تم إلغاء تجاوز شرط الفوارغ'))
    },
    onError: (error: unknown) => {
      if (shouldSkipToast(error)) return
      toast.error(getErrorMessage(error, t('تعذر إلغاء التجاوز')))
    },
  })
}
