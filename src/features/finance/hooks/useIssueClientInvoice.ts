import { useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { toast } from 'sonner'
import {
  clientInvoiceKeys,
  clientLedgerKeys,
  notificationKeys,
  shipmentKeys,
  yardEntryKeys,
  yardExitKeys,
} from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { clientInvoiceService } from '../api/clientInvoiceService'
import type {
  CollectClientInvoicePayload,
  CollectClientInvoiceResult,
  IssueClientInvoicePayload,
  IssueCombinedClientInvoicePayload,
  PayBrokerCommissionPayload,
} from '../types/clientInvoice.type'
import { t } from '@/i18n/t'

function toastIssueError(error: unknown, fallback: string) {
  if (axios.isAxiosError(error) && error.response?.status === 403) {
    toast.error(t('ليس لديك صلاحية لإصدار الفاتورة'))
    return
  }
  const fields = getValidationErrors(error)
  const firstField = fields ? Object.values(fields).flat()[0] : undefined
  toast.error(firstField || getErrorMessage(error, fallback))
}

export function useIssueClearanceInvoice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      shipmentId,
      payload,
    }: {
      shipmentId: number
      payload?: IssueClientInvoicePayload
    }) =>
      clientInvoiceService.issueClearance(shipmentId, payload, { skipGlobalErrorHandler: true }),
    onSuccess: (invoice, { shipmentId }) => {
      queryClient.invalidateQueries({ queryKey: clientInvoiceKeys.all })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.charges(shipmentId) })
      queryClient.invalidateQueries({ queryKey: notificationKeys.all })
      queryClient.invalidateQueries({ queryKey: clientLedgerKeys.all })
      queryClient.setQueryData(clientInvoiceKeys.detail(invoice.id), invoice)
      toast.success(
        invoice.invoice_number
          ? `تم إصدار فاتورة التخليص ${invoice.invoice_number}`
          : t('تم إصدار فاتورة التخليص')
      )
    },
    onError: (error: unknown) => toastIssueError(error, t('تعذر إصدار فاتورة التخليص')),
  })
}

export function useIssueCombinedInvoice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      shipmentId,
      payload,
    }: {
      shipmentId: number
      payload?: IssueCombinedClientInvoicePayload
    }) =>
      clientInvoiceService.issueCombined(shipmentId, payload, { skipGlobalErrorHandler: true }),
    onSuccess: (invoice, { shipmentId }) => {
      queryClient.invalidateQueries({ queryKey: clientInvoiceKeys.all })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.charges(shipmentId) })
      queryClient.invalidateQueries({ queryKey: notificationKeys.all })
      queryClient.invalidateQueries({ queryKey: clientLedgerKeys.all })
      queryClient.setQueryData(clientInvoiceKeys.detail(invoice.id), invoice)
      toast.success(
        invoice.invoice_number
          ? `تم إصدار الفاتورة المجمّعة ${invoice.invoice_number}`
          : t('تم إصدار الفاتورة المجمّعة')
      )
    },
    onError: (error: unknown) => toastIssueError(error, t('تعذر إصدار الفاتورة المجمّعة')),
  })
}

export function useIssueYardInvoice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      yardExitId,
      payload,
    }: {
      yardExitId: number
      payload?: IssueClientInvoicePayload
    }) => clientInvoiceService.issueYard(yardExitId, payload, { skipGlobalErrorHandler: true }),
    onSuccess: (invoice, { yardExitId }) => {
      queryClient.invalidateQueries({ queryKey: clientInvoiceKeys.all })
      queryClient.invalidateQueries({ queryKey: yardExitKeys.all })
      queryClient.invalidateQueries({ queryKey: yardExitKeys.detail(yardExitId) })
      queryClient.invalidateQueries({ queryKey: yardEntryKeys.all })
      queryClient.invalidateQueries({ queryKey: notificationKeys.all })
      queryClient.invalidateQueries({ queryKey: clientLedgerKeys.all })
      queryClient.setQueryData(clientInvoiceKeys.detail(invoice.id), invoice)
      toast.success(
        invoice.invoice_number
          ? `تم إصدار فاتورة الساحة ${invoice.invoice_number}`
          : t('تم إصدار فاتورة الساحة')
      )
    },
    onError: (error: unknown) => toastIssueError(error, t('تعذر إصدار فاتورة الساحة')),
  })
}

export function useCollectClientInvoice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number
      payload: CollectClientInvoicePayload
    }) => clientInvoiceService.collect(id, payload, { skipGlobalErrorHandler: true }),
    onSuccess: (result: CollectClientInvoiceResult) => {
      queryClient.invalidateQueries({ queryKey: clientInvoiceKeys.all })
      queryClient.invalidateQueries({ queryKey: clientLedgerKeys.all })
      if (result.kind === 'invoice') {
        queryClient.setQueryData(clientInvoiceKeys.detail(result.invoice.id), result.invoice)
        toast.success(
          result.invoice.invoice_number
            ? `تم تحصيل الفاتورة ${result.invoice.invoice_number}`
            : t('تم تحصيل الفاتورة')
        )
        return
      }
      toast.success(t('تم تحصيل الفاتورة وطباعة الإيصال'))
    },
    onError: (error: unknown) => toastIssueError(error, t('تعذر تحصيل الفاتورة')),
  })
}

export function usePayBrokerCommission() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number
      payload: PayBrokerCommissionPayload
    }) => clientInvoiceService.payBrokerCommission(id, payload, { skipGlobalErrorHandler: true }),
    onSuccess: (invoice) => {
      queryClient.invalidateQueries({ queryKey: clientInvoiceKeys.all })
      queryClient.setQueryData(clientInvoiceKeys.detail(invoice.id), invoice)
      toast.success(t('تم سداد عمولة الوسيط'))
    },
    onError: (error: unknown) => toastIssueError(error, t('تعذر سداد عمولة الوسيط')),
  })
}
