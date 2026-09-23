import { axiosInstance } from '@/lib/axios'
import type {
  AccountStatementReport,
  BalanceSheetReport,
  ClientStatementReport,
  ClientsReport,
  OperationalExpensesReport,
  PaidReturnedFeesReport,
  ProfitLossReport,
  ShipmentsReport,
  TrialBalanceReport,
  UninvoicedFeesReport,
  VehiclesReport,
} from '../types/financialReport.type'
import { downloadAuthorizedFile } from '../utils/authorizedDownload'

export type FinancialReportExportKind =
  | 'trial-balance'
  | 'profit-loss'
  | 'balance-sheet'
  | 'account-statement'
  | 'client-statement'
  | 'clients'
  | 'shipments'
  | 'uninvoiced-fees'
  | 'paid-returned-fees'
  | 'vehicles'
  | 'expenses'
  | 'general-expenses'
  | 'transport-expenses'

export type FinancialReportExportFormat = 'pdf' | 'xlsx'

export const financialReportService = {
  accountStatement: async (
    accountId: number,
    params?: { from_date?: string; to_date?: string }
  ): Promise<AccountStatementReport> => {
    const res = await axiosInstance.get<AccountStatementReport>(
      `/financial-reports/accounts/${accountId}/statement`,
      { params, skipGlobalErrorHandler: true }
    )
    return res.data
  },

  clientStatement: async (
    clientId: number,
    params?: { from_date?: string; to_date?: string }
  ): Promise<ClientStatementReport> => {
    const res = await axiosInstance.get<ClientStatementReport>(
      `/financial-reports/clients/${clientId}/statement`,
      { params, skipGlobalErrorHandler: true }
    )
    return res.data
  },

  trialBalance: async (asOfDate?: string): Promise<TrialBalanceReport> => {
    const res = await axiosInstance.get<TrialBalanceReport>('/financial-reports/trial-balance', {
      params: { as_of_date: asOfDate || undefined },
      skipGlobalErrorHandler: true,
    })
    return res.data
  },

  profitAndLoss: async (params?: {
    from_date?: string
    to_date?: string
  }): Promise<ProfitLossReport> => {
    const res = await axiosInstance.get<ProfitLossReport>('/financial-reports/profit-loss', {
      params,
      skipGlobalErrorHandler: true,
    })
    return res.data
  },

  balanceSheet: async (asOfDate?: string): Promise<BalanceSheetReport> => {
    const res = await axiosInstance.get<BalanceSheetReport>('/financial-reports/balance-sheet', {
      params: { as_of_date: asOfDate || undefined },
      skipGlobalErrorHandler: true,
    })
    return res.data
  },

  clients: async (params?: {
    from_date?: string
    to_date?: string
    page?: number
    per_page?: number
  }): Promise<ClientsReport> => {
    const res = await axiosInstance.get<ClientsReport>('/financial-reports/clients', {
      params,
      skipGlobalErrorHandler: true,
    })
    return res.data
  },

  shipments: async (params?: {
    from_date?: string
    to_date?: string
    page?: number
    per_page?: number
  }): Promise<ShipmentsReport> => {
    const res = await axiosInstance.get<ShipmentsReport>('/financial-reports/shipments', {
      params,
      skipGlobalErrorHandler: true,
    })
    return res.data
  },

  uninvoicedFees: async (params?: {
    from_date?: string
    to_date?: string
  }): Promise<UninvoicedFeesReport> => {
    const res = await axiosInstance.get<UninvoicedFeesReport>('/financial-reports/uninvoiced-fees', {
      params,
      skipGlobalErrorHandler: true,
    })
    return res.data
  },

  paidReturnedFees: async (params?: {
    from_date?: string
    to_date?: string
  }): Promise<PaidReturnedFeesReport> => {
    const res = await axiosInstance.get<PaidReturnedFeesReport>(
      '/financial-reports/paid-returned-fees',
      {
        params,
        skipGlobalErrorHandler: true,
      }
    )
    return res.data
  },

  vehicles: async (params?: {
    from_date?: string
    to_date?: string
  }): Promise<VehiclesReport> => {
    const res = await axiosInstance.get<VehiclesReport>('/financial-reports/vehicles', {
      params,
      skipGlobalErrorHandler: true,
    })
    return res.data
  },

  expenses: async (params?: {
    from_date?: string
    to_date?: string
    source?: string
    transport_kind?: string | null
  }): Promise<OperationalExpensesReport> => {
    const res = await axiosInstance.get<OperationalExpensesReport>('/financial-reports/expenses', {
      params: {
        from_date: params?.from_date,
        to_date: params?.to_date,
        source: params?.source,
        transport_kind: params?.transport_kind || undefined,
      },
      skipGlobalErrorHandler: true,
    })
    return res.data
  },

  export: async (params: {
    report: FinancialReportExportKind
    format: FinancialReportExportFormat
    account_id?: number
    client_id?: number
    from_date?: string
    to_date?: string
    as_of_date?: string
    source?: string
    transport_kind?: string | null
  }): Promise<Blob> => {
    return downloadAuthorizedFile('/financial-reports/export', {
      report: params.report,
      format: params.format,
      account_id: params.account_id,
      client_id: params.client_id,
      from_date: params.from_date,
      to_date: params.to_date,
      as_of_date: params.as_of_date,
      source: params.source,
      transport_kind: params.transport_kind || undefined,
    })
  },
}
