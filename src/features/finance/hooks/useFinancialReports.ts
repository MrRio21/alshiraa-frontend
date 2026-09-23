import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { financialReportKeys } from '@/lib/query-keys'
import { useAuthStore } from '@/store/authStore'
import { financialReportService } from '../api/financialReportService'
import { FINANCE_PERMISSIONS } from '../constants/finance.constants'

function noRetry403(count: number, error: unknown) {
  if (axios.isAxiosError(error) && error.response?.status === 403) return false
  return count < 1
}

export function useTrialBalance(asOfDate?: string, enabled = true) {
  const can = useAuthStore((state) => state.hasPermission(FINANCE_PERMISSIONS.reportTrialBalance))
  return useQuery({
    queryKey: financialReportKeys.trialBalance(asOfDate),
    queryFn: () => financialReportService.trialBalance(asOfDate),
    enabled: enabled && can,
    retry: noRetry403,
  })
}

export function useProfitAndLoss(
  params?: { from_date?: string; to_date?: string },
  enabled = true
) {
  const can = useAuthStore((state) => state.hasPermission(FINANCE_PERMISSIONS.reportProfitLoss))
  return useQuery({
    queryKey: financialReportKeys.profitLoss(params),
    queryFn: () => financialReportService.profitAndLoss(params),
    enabled: enabled && can,
    retry: noRetry403,
  })
}

export function useBalanceSheet(asOfDate?: string, enabled = true) {
  const can = useAuthStore((state) => state.hasPermission(FINANCE_PERMISSIONS.reportBalanceSheet))
  return useQuery({
    queryKey: financialReportKeys.balanceSheet(asOfDate),
    queryFn: () => financialReportService.balanceSheet(asOfDate),
    enabled: enabled && can,
    retry: noRetry403,
  })
}

export function useAccountStatement(
  accountId: number | undefined,
  params?: { from_date?: string; to_date?: string },
  enabled = true
) {
  const can = useAuthStore((state) =>
    state.hasPermission(FINANCE_PERMISSIONS.reportAccountStatement)
  )
  return useQuery({
    queryKey: financialReportKeys.accountStatement(accountId ?? 0, params),
    queryFn: () => financialReportService.accountStatement(accountId!, params),
    enabled: enabled && can && accountId != null && accountId > 0,
    retry: noRetry403,
  })
}

export function useClientStatement(
  clientId: number | undefined,
  params?: { from_date?: string; to_date?: string },
  enabled = true
) {
  const can = useAuthStore((state) =>
    state.hasPermission(FINANCE_PERMISSIONS.reportClientStatement)
  )
  return useQuery({
    queryKey: financialReportKeys.clientStatement(clientId ?? 0, params),
    queryFn: () => financialReportService.clientStatement(clientId!, params),
    enabled: enabled && can && clientId != null && clientId > 0,
    retry: noRetry403,
  })
}

export function useClientsReport(
  params?: { from_date?: string; to_date?: string; page?: number; per_page?: number },
  enabled = true
) {
  const can = useAuthStore((state) => state.hasPermission(FINANCE_PERMISSIONS.reportClients))
  return useQuery({
    queryKey: financialReportKeys.clients(params),
    queryFn: () => financialReportService.clients(params),
    enabled: enabled && can,
    retry: noRetry403,
  })
}

export function useShipmentsReport(
  params?: { from_date?: string; to_date?: string; page?: number; per_page?: number },
  enabled = true
) {
  const can = useAuthStore((state) => state.hasPermission(FINANCE_PERMISSIONS.reportShipments))
  return useQuery({
    queryKey: financialReportKeys.shipments(params),
    queryFn: () => financialReportService.shipments(params),
    enabled: enabled && can,
    retry: noRetry403,
  })
}

export function useUninvoicedFeesReport(
  params?: { from_date?: string; to_date?: string },
  enabled = true
) {
  const can = useAuthStore((state) =>
    state.hasPermission(FINANCE_PERMISSIONS.reportUninvoicedFees)
  )
  return useQuery({
    queryKey: financialReportKeys.uninvoicedFees(params),
    queryFn: () => financialReportService.uninvoicedFees(params),
    enabled: enabled && can,
    retry: noRetry403,
  })
}

export function usePaidReturnedFeesReport(
  params?: { from_date?: string; to_date?: string },
  enabled = true
) {
  const can = useAuthStore((state) =>
    state.hasPermission(FINANCE_PERMISSIONS.reportPaidReturnedFees)
  )
  return useQuery({
    queryKey: financialReportKeys.paidReturnedFees(params),
    queryFn: () => financialReportService.paidReturnedFees(params),
    enabled: enabled && can,
    retry: noRetry403,
  })
}

export function useVehiclesReport(
  params?: { from_date?: string; to_date?: string },
  enabled = true
) {
  const can = useAuthStore((state) => state.hasPermission(FINANCE_PERMISSIONS.reportVehicles))
  return useQuery({
    queryKey: financialReportKeys.vehicles(params),
    queryFn: () => financialReportService.vehicles(params),
    enabled: enabled && can,
    retry: noRetry403,
  })
}

export function useOperationalExpensesReport(
  params?: {
    from_date?: string
    to_date?: string
    source?: string
    transport_kind?: string | null
  },
  enabled = true
) {
  const can = useAuthStore((state) => state.hasPermission(FINANCE_PERMISSIONS.reportExpenses))
  return useQuery({
    queryKey: financialReportKeys.expenses(params),
    queryFn: () => financialReportService.expenses(params),
    enabled: enabled && can,
    retry: noRetry403,
  })
}
