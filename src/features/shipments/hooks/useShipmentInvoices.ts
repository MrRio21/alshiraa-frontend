import axios from 'axios'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { paymentRequestKeys, shipmentKeys } from '@/lib/query-keys'
import { getErrorMessage, isGloballyHandledHttpError } from '@/lib/axios'
import { invalidateShipmentLists } from './useShipments'
import {
  shipmentInvoiceService,
  type UploadShipmentInvoiceInput,
} from '../api/shipmentInvoiceService'
import { t } from '@/i18n/t'

function isForbidden(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 403
}

function invalidateInvoiceQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  shipmentId: number
) {
  queryClient.invalidateQueries({ queryKey: shipmentKeys.chargeInvoices(shipmentId) })
  queryClient.invalidateQueries({ queryKey: shipmentKeys.charges(shipmentId) })
  queryClient.invalidateQueries({ queryKey: shipmentKeys.paymentRequests(shipmentId) })
  queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
  queryClient.invalidateQueries({ queryKey: shipmentKeys.followUp(shipmentId) })
  queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(shipmentId) })
  queryClient.invalidateQueries({ queryKey: shipmentKeys.activity(shipmentId) })
  queryClient.invalidateQueries({ queryKey: paymentRequestKeys.lists() })
  invalidateShipmentLists(queryClient)
}

export function useShipmentInvoices(shipmentId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: shipmentKeys.chargeInvoices(shipmentId!),
    queryFn: () => shipmentInvoiceService.list(shipmentId!, { skipGlobalErrorHandler: true }),
    enabled: !!shipmentId && shipmentId > 0 && enabled,
    retry: (count, error) => (isForbidden(error) ? false : count < 1),
  })
}

export function useUploadShipmentInvoice(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: UploadShipmentInvoiceInput) =>
      shipmentInvoiceService.upload(shipmentId, data, { skipGlobalErrorHandler: true }),
    onSuccess: () => {
      invalidateInvoiceQueries(queryClient, shipmentId)
      toast.success(t('تم إرفاق الفاتورة'))
    },
    onError: (error: unknown) => {
      if (isForbidden(error)) {
        toast.error(t('ليست لديك صلاحية رفع فاتورة لهذه الشحنة'))
        return
      }
      if (isGloballyHandledHttpError(error, 409)) return
      toast.error(getErrorMessage(error, t('فشل رفع الفاتورة')))
    },
  })
}
