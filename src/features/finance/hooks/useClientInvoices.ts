import { keepPreviousData, useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { clientInvoiceKeys } from '@/lib/query-keys'
import type { PaginationParams } from '@/types/api.type'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { CLIENT_INVOICE_PERMISSIONS } from '../constants/clientInvoice.constants'
import { clientInvoiceService } from '../api/clientInvoiceService'
import type {
  BrokerCommissionListParams,
  ClearanceReadyToIssueParams,
  ClientInvoice,
  ClientInvoiceListParams,
  ShipmentInvoiceBoardParams,
  UnexportedClearanceInvoiceParams,
} from '../types/clientInvoice.type'

export function useClientInvoices(params?: ClientInvoiceListParams, enabled = true) {
  const canIndex = useAuthStore((state) => state.hasPermission(CLIENT_INVOICE_PERMISSIONS.index))
  return useQuery({
    queryKey: clientInvoiceKeys.list(params as PaginationParams | undefined),
    queryFn: () => clientInvoiceService.list(params, { skipGlobalErrorHandler: true }),
    enabled: enabled && canIndex,
    placeholderData: keepPreviousData,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}

export function useBrokerCommissions(params?: BrokerCommissionListParams, enabled = true) {
  const canIndex = useAuthStore((state) => state.hasPermission(CLIENT_INVOICE_PERMISSIONS.index))
  return useQuery({
    queryKey: clientInvoiceKeys.brokerCommissions(params),
    queryFn: () =>
      clientInvoiceService.listBrokerCommissions(params, { skipGlobalErrorHandler: true }),
    enabled: enabled && canIndex,
    placeholderData: keepPreviousData,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}
export function useShipmentInvoiceBoard(params?: ShipmentInvoiceBoardParams, enabled = true) {
  const canIndex = useAuthStore((state) => state.hasPermission(CLIENT_INVOICE_PERMISSIONS.index))
  return useQuery({
    queryKey: clientInvoiceKeys.byShipment(params),
    queryFn: () => clientInvoiceService.listByShipment(params, { skipGlobalErrorHandler: true }),
    enabled: enabled && canIndex,
    placeholderData: keepPreviousData,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}

/** Clearance invoices not yet PDF-exported — GET /client-invoices/clearance/unexported */
export function useUnexportedClearanceInvoices(
  params?: UnexportedClearanceInvoiceParams,
  enabled = true
) {
  const canIndex = useAuthStore((state) => state.hasPermission(CLIENT_INVOICE_PERMISSIONS.index))
  return useQuery({
    queryKey: clientInvoiceKeys.unexportedClearance(params),
    queryFn: () =>
      clientInvoiceService.listUnexportedClearance(params, { skipGlobalErrorHandler: true }),
    enabled: enabled && canIndex,
    placeholderData: keepPreviousData,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}

/** Shipments ready to issue clearance invoice — GET /client-invoices/clearance/ready-to-issue */
export function useClearanceReadyToIssue(
  params?: ClearanceReadyToIssueParams,
  enabled = true
) {
  const canIndex = useAuthStore((state) => state.hasPermission(CLIENT_INVOICE_PERMISSIONS.index))
  return useQuery({
    queryKey: clientInvoiceKeys.readyToIssueClearance(params),
    queryFn: () =>
      clientInvoiceService.listClearanceReadyToIssue(params, { skipGlobalErrorHandler: true }),
    enabled: enabled && canIndex,
    placeholderData: keepPreviousData,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}

export function useClientInvoice(id: number | undefined, enabled = true) {
  const canShow = useAuthStore((state) => state.hasPermission(CLIENT_INVOICE_PERMISSIONS.show))
  return useQuery({
    queryKey: clientInvoiceKeys.detail(id ?? 0),
    queryFn: () => clientInvoiceService.getById(id!, { skipGlobalErrorHandler: true }),
    enabled: enabled && canShow && id != null && id > 0,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && (error.response?.status === 403 || error.response?.status === 404)) {
        return false
      }
      return count < 1
    },
  })
}

/** Authoritative existing-invoice lookup: GET /client-invoices?transport_order_id={id} */
export function useTransportOrderClientInvoices(
  transportOrderId: number | undefined,
  enabled = true
) {
  const query = useClientInvoices(
    {
      transport_order_id: transportOrderId,
      per_page: 20,
    },
    enabled && transportOrderId != null && transportOrderId > 0
  )

  const invoices: ClientInvoice[] = getPaginatedItems(query.data)
  const existingInvoice = invoices[0] ?? null

  return {
    ...query,
    invoices,
    existingInvoice,
    hasExistingInvoice: existingInvoice != null,
  }
}

export function useShipmentClientInvoices(shipmentId: number | undefined, enabled = true) {
  const query = useClientInvoices(
    { shipment_id: shipmentId, per_page: 50 },
    enabled && shipmentId != null && shipmentId > 0
  )
  const invoices: ClientInvoice[] = getPaginatedItems(query.data)
  return { ...query, invoices, existingInvoice: invoices[0] ?? null }
}

export function useYardExitClientInvoices(yardExitId: number | undefined, enabled = true) {
  const query = useClientInvoices(
    { yard_exit_id: yardExitId, source: 'yard', per_page: 20 },
    enabled && yardExitId != null && yardExitId > 0
  )
  const invoices: ClientInvoice[] = getPaginatedItems(query.data)
  return { ...query, invoices, existingInvoice: invoices[0] ?? null }
}
