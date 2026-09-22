import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { toast } from 'sonner'
import { containerExtensionKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'
import { t } from '@/i18n/t'
import { containerExtensionService } from '../api/containerExtensionService'
import type {
  ConfirmEmptyReturnPayload,
  ConfirmExtensionPayload,
  ContainerExtensionWorkspaceParams,
  CreateExtensionRequestPayload,
  UploadExtensionInvoicePayload,
} from '../types/containerExtension.type'

function retryUnlessForbidden(count: number, error: unknown) {
  if (axios.isAxiosError(error) && error.response?.status === 403) return false
  return count < 1
}

export function invalidateContainerExtensionWorkspace(
  queryClient: ReturnType<typeof useQueryClient>
) {
  return queryClient.invalidateQueries({
    queryKey: [...containerExtensionKeys.all, 'workspace'],
  })
}

export function invalidateContainerExtensionShipment(
  queryClient: ReturnType<typeof useQueryClient>,
  shipmentId: number
) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: containerExtensionKeys.shipment(shipmentId) }),
    invalidateContainerExtensionWorkspace(queryClient),
  ])
}

export function useContainerExtensionWorkspace(
  params: ContainerExtensionWorkspaceParams,
  enabled = true
) {
  return useQuery({
    queryKey: containerExtensionKeys.workspace(params),
    queryFn: () => containerExtensionService.workspace(params, { skipGlobalErrorHandler: true }),
    enabled,
    retry: retryUnlessForbidden,
  })
}

export function useContainerExtensionShipment(shipmentId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: containerExtensionKeys.shipment(shipmentId ?? 0),
    queryFn: () =>
      containerExtensionService.shipment(shipmentId!, { skipGlobalErrorHandler: true }),
    enabled: Boolean(shipmentId) && shipmentId! > 0 && enabled,
    retry: retryUnlessForbidden,
  })
}

export function useCreateExtensionRequest(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateExtensionRequestPayload) =>
      containerExtensionService.createRequest(shipmentId, payload, {
        skipGlobalErrorHandler: true,
      }),
    onSuccess: async () => {
      await invalidateContainerExtensionShipment(queryClient, shipmentId)
      toast.success(t('تم إنشاء طلب التمديد'))
    },
  })
}

export function useMarkExtensionRequested(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (requestId: number) =>
      containerExtensionService.markRequested(requestId, { skipGlobalErrorHandler: true }),
    onSuccess: async () => {
      await invalidateContainerExtensionShipment(queryClient, shipmentId)
      toast.success(t('تم طلب التمديد'))
    },
  })
}

export function useConfirmExtension(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      requestId,
      payload,
    }: {
      requestId: number
      payload: ConfirmExtensionPayload
    }) => containerExtensionService.confirm(requestId, payload, { skipGlobalErrorHandler: true }),
    onSuccess: async () => {
      await invalidateContainerExtensionShipment(queryClient, shipmentId)
      toast.success(t('تم تأكيد التمديد'))
    },
  })
}

export function useUploadExtensionInvoice(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      requestId,
      payload,
    }: {
      requestId: number
      payload: UploadExtensionInvoicePayload
    }) =>
      containerExtensionService.uploadInvoice(requestId, payload, {
        skipGlobalErrorHandler: true,
      }),
    onSuccess: async () => {
      await invalidateContainerExtensionShipment(queryClient, shipmentId)
      toast.success(t('تم إرفاق فاتورة التمديد'))
    },
  })
}

export function useConfirmEmptyReturn(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      containerId,
      payload,
    }: {
      containerId: number
      payload: ConfirmEmptyReturnPayload
    }) =>
      containerExtensionService.confirmEmptyReturn(containerId, payload, {
        skipGlobalErrorHandler: true,
      }),
    onSuccess: async () => {
      await invalidateContainerExtensionShipment(queryClient, shipmentId)
      toast.success(t('تم تأكيد رجوع الحاوية'))
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, t('تعذر تأكيد رجوع الحاوية')))
    },
  })
}
