import { useQuery } from '@tanstack/react-query'
import { accountingKeys } from '@/lib/query-keys'
import { financialReportsService } from '../api/financialReportsService'
import type { FinancialReportKey, FinancialReportParams } from '../types/financialReport.type'

/** The reports the user may run (their permissions decide). */
export function useAvailableFinancialReports() {
  return useQuery({
    queryKey: [...accountingKeys.all, 'financial-reports'],
    queryFn: () => financialReportsService.available(),
    staleTime: 10 * 60 * 1000,
  })
}

/** A report's result; runs only once the page submitted its filters. */
export function useFinancialReport(report: FinancialReportKey | null, params: FinancialReportParams | null) {
  return useQuery({
    queryKey: [...accountingKeys.all, 'financial-reports', report, params],
    queryFn: () => financialReportsService.run(report as FinancialReportKey, params as FinancialReportParams),
    enabled: report !== null && params !== null,
  })
}
