import { useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { toast } from 'sonner'
import {
  clientInvoiceKeys,
  notificationKeys,
  shipmentKeys,
  transportOrderKeys,
} from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { clientInvoiceService } from '../api/clientInvoiceService'
import type { ClientInvoice, IssueTransportInvoicePayload } from '../types/clientInvoice.type'
import { t } from '@/i18n/t'

function invalidateAfterTransportInvoice(
  queryClient: ReturnType<typeof useQueryClient>,
  invoice: ClientInvoice,
  transportOrderId: number
) {
  queryClient.invalidateQueries({ queryKey: clientInvoiceKeys.all })
  queryClient.invalidateQueries({ queryKey: transportOrderKeys.lists() })
  queryClient.invalidateQueries({ queryKey: transportOrderKeys.detail(transportOrderId) })
  queryClient.invalidateQueries({ queryKey: transportOrderKeys.billingReadiness(transportOrderId) })
  queryClient.invalidateQueries({ queryKey: transportOrderKeys.costSummary(transportOrderId) })
  queryClient.invalidateQueries({ queryKey: ['financeStats'] })
  queryClient.invalidateQueries({ queryKey: notificationKeys.all })
  if (invoice.shipment_id) {
    queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(invoice.shipment_id) })
    queryClient.invalidateQueries({ queryKey: shipmentKeys.charges(invoice.shipment_id) })
    queryClient.invalidateQueries({ queryKey: shipmentKeys.paymentRequests(invoice.shipment_id) })
  }
  if (invoice.id) {
    queryClient.setQueryData(clientInvoiceKeys.detail(invoice.id), invoice)
  }
}

export function useIssueTransportInvoice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      transportOrderId,
      payload,
    }: {
      transportOrderId: number
      payload?: IssueTransportInvoicePayload
    }) =>
      clientInvoiceService.issueTransport(transportOrderId, payload, {
        skipGlobalErrorHandler: true,
      }),
    onSuccess: (invoice, { transportOrderId }) => {
      invalidateAfterTransportInvoice(queryClient, invoice, transportOrderId)
      toast.success(
        invoice.invoice_number
          ? `تم إصدار فاتورة النقل ${invoice.invoice_number}`
          : t('تم إصدار فاتورة النقل')
      )
    },
    onError: (error: unknown, { transportOrderId }) => {
      queryClient.invalidateQueries({ queryKey: clientInvoiceKeys.all })
      queryClient.invalidateQueries({ queryKey: transportOrderKeys.detail(transportOrderId) })
      queryClient.invalidateQueries({ queryKey: transportOrderKeys.billingReadiness(transportOrderId) })
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        toast.error(t('ليس لديك صلاحية لإصدار فاتورة النقل'))
        return
      }
      const fields = getValidationErrors(error)
      const firstField = fields ? Object.values(fields).flat()[0] : undefined
      toast.error(firstField || getErrorMessage(error, t('تعذر إصدار فاتورة النقل')))
    },
  })
}
