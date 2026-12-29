import { axiosInstance } from '@/lib/axios'
import type { FinancialReportKey, FinancialReportOption, FinancialReportParams, FinancialReportResult, ReportDriverOption, ReportScope, ReportYardOption, ShipmentProfitability, YardReportOptions } from '../types/financialReport.type'

const BASE = '/accounting/financial-reports'

/** Drops empty values so the query string carries only what the report needs. */
export function reportQuery(params: FinancialReportParams): Record<string, string> {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== null && value !== undefined && value !== '').map(([key, value]) => [key, String(value)]),
  )
}

const reportsApi = (base: string) => ({
  available: async (): Promise<FinancialReportOption[]> => {
    const res = await axiosInstance.get<FinancialReportOption[]>(base)
    return res.data
  },

  run: async (report: FinancialReportKey, params: FinancialReportParams): Promise<FinancialReportResult> => {
    const res = await axiosInstance.get<FinancialReportResult>(`${base}/${report}`, { params: reportQuery(params) })
    return res.data
  },

  pdfPath: (report: FinancialReportKey): string => `${base}/${report}/pdf`,
})

/** The company's reports: available ones, a report's result and its PDF. */
export const financialReportsService = {
  ...reportsApi(BASE),

  /** The drivers the driver statement can be run for, former ones too. */
  drivers: async (): Promise<ReportDriverOption[]> => {
    const res = await axiosInstance.get<ReportDriverOption[]>(`${BASE}/drivers`)
    return res.data
  },

  /** The yards a report can be run for. */
  yards: async (): Promise<ReportYardOption[]> => {
    const res = await axiosInstance.get<ReportYardOption[]>(`${BASE}/yards`)
    return res.data
  },

  /** One shipment's revenue, cost and profit (to date when no period), with its lines. */
  shipmentProfitability: async (shipmentId: number, period?: { from?: string; to?: string }): Promise<ShipmentProfitability> => {
    const res = await axiosInstance.get<ShipmentProfitability>(`/accounting/shipments/${shipmentId}/profitability`, { params: period })
    return res.data
  },
}

const YARDS = '/accounting/yard-reports'

/** The yards' own reports: only the user's yards. */
export const yardReportsService = {
  ...reportsApi(YARDS),

  options: async (): Promise<YardReportOptions> => {
    const res = await axiosInstance.get<YardReportOptions>(`${YARDS}/options`)
    return res.data
  },
}

export const reportsService = (scope: ReportScope) => (scope === 'yards' ? yardReportsService : financialReportsService)
