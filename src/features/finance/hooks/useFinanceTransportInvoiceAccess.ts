import { useAuthStore } from '@/store/authStore'
import { TRANSPORT_ORDER_PERMISSIONS } from '@/features/transport/constants/transportOrder.constants'
import { CLIENT_INVOICE_PERMISSIONS } from '../constants/clientInvoice.constants'

export function useFinanceTransportInvoiceAccess() {
  const hasPermission = useAuthStore((state) => state.hasPermission)

  const canIndexOrders = hasPermission(TRANSPORT_ORDER_PERMISSIONS.index)
  const canShowOrder = hasPermission(TRANSPORT_ORDER_PERMISSIONS.show)
  const canReadBilling = hasPermission(TRANSPORT_ORDER_PERMISSIONS.billingReadiness)
  const canReadCost = hasPermission(TRANSPORT_ORDER_PERMISSIONS.costSummary)
  const canIndexInvoices = hasPermission(CLIENT_INVOICE_PERMISSIONS.index)
  const canStoreInvoice = hasPermission(CLIENT_INVOICE_PERMISSIONS.store)
  const canPrintInvoice = hasPermission(CLIENT_INVOICE_PERMISSIONS.print)

  const missingReadPermissions: string[] = []
  if (!canIndexOrders) missingReadPermissions.push(TRANSPORT_ORDER_PERMISSIONS.index)
  if (!canShowOrder) missingReadPermissions.push(TRANSPORT_ORDER_PERMISSIONS.show)
  if (!canReadBilling) missingReadPermissions.push(TRANSPORT_ORDER_PERMISSIONS.billingReadiness)

  return {
    canIndexOrders,
    canShowOrder,
    canReadBilling,
    canReadCost,
    canIndexInvoices,
    canStoreInvoice,
    canPrintInvoice,
    missingReadPermissions,
    hasReadGap: missingReadPermissions.length > 0,
  }
}
