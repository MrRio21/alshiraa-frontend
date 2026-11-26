import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getErrorMessage, getValidationErrors, isGloballyHandledHttpError } from '@/lib/axios'
import { transportWorkQueueKeys } from '@/lib/query-keys'
import { t } from '@/i18n/t'
import { transportShipmentService } from '../api/transportShipmentService'
import type { TransportWorkQueueItem } from '../types/transportWorkQueue.type'
import type {
  CreateTransportShipmentPayload,
  SetTransportShipmentReturnDatePayload,
  TransportShipmentContainerInput,
  UpdateTransportShipmentPayload,
} from '../types/transportShipment.type'

/** 403/409 are toasted globally; 422 is mapped onto form fields by the caller. */
function shouldSkipToast(error: unknown): boolean {
  return (
    isGloballyHandledHttpError(error, 403) ||
    isGloballyHandledHttpError(error, 409) ||
    getValidationErrors(error) !== null
  )
}

function useStoreItem() {
  const queryClient = useQueryClient()
  return (item: TransportWorkQueueItem) => {
    queryClient.setQueryData(transportWorkQueueKeys.detail(item.shipment_id), item)
    void queryClient.invalidateQueries({ queryKey: transportWorkQueueKeys.lists() })
  }
}

function errorHandler(fallback: string) {
  return (error: unknown) => {
    if (shouldSkipToast(error)) return
    toast.error(getErrorMessage(error, t(fallback)))
  }
}

const NEXT_NUMBER_KEY = ['transport-shipments', 'next-number'] as const

/** The operation number the next shipment will get, shown on the create form. */
export function useNextTransportShipmentNumber() {
  return useQuery({
    queryKey: NEXT_NUMBER_KEY,
    queryFn: () => transportShipmentService.nextNumber(),
    staleTime: 0,
    refetchOnWindowFocus: true,
  })
}

export function useCreateTransportShipment() {
  const queryClient = useQueryClient()
  const storeItem = useStoreItem()
  return useMutation({
    mutationFn: (payload: CreateTransportShipmentPayload) => transportShipmentService.create(payload),
    onSuccess: (item) => {
      storeItem(item)
      void queryClient.invalidateQueries({ queryKey: NEXT_NUMBER_KEY })
      toast.success(t('تم تسجيل شحنة النقل'))
    },
    onError: errorHandler('تعذر تسجيل شحنة النقل'),
  })
}

export function useUpdateTransportShipment(shipmentId: number) {
  const storeItem = useStoreItem()
  return useMutation({
    mutationFn: (payload: UpdateTransportShipmentPayload) =>
      transportShipmentService.update(shipmentId, payload),
    onSuccess: (item) => {
      storeItem(item)
      toast.success(t('تم حفظ بيانات الشحنة'))
    },
    onError: errorHandler('تعذر حفظ بيانات الشحنة'),
  })
}

export function useAddTransportShipmentContainer(shipmentId: number) {
  const storeItem = useStoreItem()
  return useMutation({
    mutationFn: (payload: TransportShipmentContainerInput) =>
      transportShipmentService.addContainer(shipmentId, payload),
    onSuccess: (item) => {
      storeItem(item)
      toast.success(t('تمت إضافة الحاوية'))
    },
    onError: errorHandler('تعذر إضافة الحاوية'),
  })
}

export function useUpdateTransportShipmentContainer(shipmentId: number) {
  const storeItem = useStoreItem()
  return useMutation({
    mutationFn: ({
      containerId,
      payload,
    }: {
      containerId: number
      payload: Partial<TransportShipmentContainerInput>
    }) => transportShipmentService.updateContainer(shipmentId, containerId, payload),
    onSuccess: (item) => {
      storeItem(item)
      toast.success(t('تم تحديث الحاوية'))
    },
    onError: errorHandler('تعذر تحديث الحاوية'),
  })
}

export function useRemoveTransportShipmentContainer(shipmentId: number) {
  const storeItem = useStoreItem()
  return useMutation({
    mutationFn: (containerId: number) => transportShipmentService.removeContainer(shipmentId, containerId),
    onSuccess: (item) => {
      storeItem(item)
      toast.success(t('تم حذف الحاوية'))
    },
    onError: errorHandler('تعذر حذف الحاوية'),
  })
}

export function useSetTransportShipmentReturnDate(shipmentId: number) {
  const storeItem = useStoreItem()
  return useMutation({
    mutationFn: (payload: SetTransportShipmentReturnDatePayload) =>
      transportShipmentService.setReturnDate(shipmentId, payload),
    onSuccess: (item) => {
      storeItem(item)
      toast.success(t('تم حفظ موعد رجوع الحاويات'))
    },
    onError: errorHandler('تعذر حفظ موعد رجوع الحاويات'),
  })
}
