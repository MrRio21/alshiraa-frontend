import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import axios from 'axios'
import { getErrorMessage, getValidationErrors, isGloballyHandledHttpError } from '@/lib/axios'
import { transportWorkQueueKeys } from '@/lib/query-keys'
import type { PaginatedResponse, PaginationParams } from '@/types/api.type'
import { transportWorkQueueService } from '../api/transportWorkQueueService'
import type {
  SetExpectedDeparturePayload,
  TransportWorkQueueItem,
  TransportWorkQueueListParams,
} from '../types/transportWorkQueue.type'
import { t } from '@/i18n/t'

function shouldSkipMutationToast(error: unknown): boolean {
  return (
    isGloballyHandledHttpError(error, 403) ||
    isGloballyHandledHttpError(error, 409) ||
    getValidationErrors(error) !== null
  )
}

function upsertWorkQueueItem(
  queryClient: ReturnType<typeof useQueryClient>,
  item: TransportWorkQueueItem
) {
  queryClient.setQueryData(transportWorkQueueKeys.detail(item.shipment_id), item)
  queryClient.setQueriesData<PaginatedResponse<TransportWorkQueueItem>>(
    { queryKey: transportWorkQueueKeys.lists() },
    (old) => {
      if (!old) return old
      return {
        ...old,
        data: old.data.map((row) => (row.shipment_id === item.shipment_id ? item : row)),
      }
    }
  )
}

export function useTransportWorkQueue(params?: TransportWorkQueueListParams, enabled = true) {
  return useQuery({
    queryKey: transportWorkQueueKeys.list(params as PaginationParams | undefined),
    queryFn: () => transportWorkQueueService.getAll(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useTransportWorkQueueItem(shipmentId: number | undefined) {
  return useQuery({
    queryKey: transportWorkQueueKeys.detail(shipmentId!),
    queryFn: () => transportWorkQueueService.getById(shipmentId!),
    enabled: shipmentId !== undefined && shipmentId > 0,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && (error.response?.status === 403 || error.response?.status === 404)) {
        return false
      }
      return count < 1
    },
  })
}

export function useMarkTransportWorkQueueWorking() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (shipmentId: number) => transportWorkQueueService.markWorking(shipmentId),
    onSuccess: (item) => {
      upsertWorkQueueItem(queryClient, item)
      void queryClient.invalidateQueries({ queryKey: transportWorkQueueKeys.lists() })
      toast.success(t('تم بدء العمل على الشحنة'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('تعذر بدء العمل على الشحنة')))
    },
  })
}

export function useSetTransportExpectedDeparture() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      shipmentId,
      payload,
    }: {
      shipmentId: number
      payload: SetExpectedDeparturePayload
    }) => transportWorkQueueService.setExpectedDeparture(shipmentId, payload),
    onSuccess: (item) => {
      upsertWorkQueueItem(queryClient, item)
      void queryClient.invalidateQueries({ queryKey: transportWorkQueueKeys.lists() })
      toast.success(t('تم حفظ موعد المغادرة المتوقع'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('تعذر حفظ موعد المغادرة المتوقع')))
    },
  })
}
