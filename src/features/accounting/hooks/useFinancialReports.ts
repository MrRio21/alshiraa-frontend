import { useQuery } from '@tanstack/react-query'
import { accountingKeys } from '@/lib/query-keys'
import { financialReportsService, reportsService, yardReportsService } from '../api/financialReportsService'
import type { FinancialReportKey, FinancialReportParams, ReportScope } from '../types/financialReport.type'

/** The reports the user may run (their permissions decide). */
export function useAvailableFinancialReports(scope: ReportScope = 'company') {
  return useQuery({
    queryKey: [...accountingKeys.all, 'financial-reports', scope, 'available'],
    queryFn: () => reportsService(scope).available(),
    staleTime: 10 * 60 * 1000,
  })
}

/** The drivers the driver statement can be run for; loads only when that report is picked. */
export function useReportDrivers(enabled: boolean) {
  return useQuery({
    queryKey: [...accountingKeys.all, 'financial-reports', 'drivers'],
    queryFn: () => financialReportsService.drivers(),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

/** The yards a sided report can be run for. */
export function useReportYards(enabled: boolean) {
  return useQuery({
    queryKey: [...accountingKeys.all, 'financial-reports', 'yards'],
    queryFn: () => financialReportsService.yards(),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

/** What the yards' reports choose from. */
export function useYardReportOptions(enabled: boolean) {
  return useQuery({
    queryKey: [...accountingKeys.all, 'financial-reports', 'yards', 'options'],
    queryFn: () => yardReportsService.options(),
    enabled,
  })
}

/** A report's result; runs only once the page submitted its filters. */
export function useFinancialReport(report: FinancialReportKey | null, params: FinancialReportParams | null, scope: ReportScope = 'company') {
  return useQuery({
    queryKey: [...accountingKeys.all, 'financial-reports', scope, report, params],
    queryFn: () => reportsService(scope).run(report as FinancialReportKey, params as FinancialReportParams),
    enabled: report !== null && params !== null,
  })
}

/** One shipment's revenue, cost and profit to date (or in a period), with its lines. */
export function useShipmentProfitability(shipmentId: number | null, period?: { from?: string; to?: string }, enabled = true) {
  return useQuery({
    queryKey: [...accountingKeys.all, 'shipment-profitability', shipmentId, period ?? null],
    queryFn: () => financialReportsService.shipmentProfitability(shipmentId as number, period),
    enabled: enabled && shipmentId !== null,
  })
}
