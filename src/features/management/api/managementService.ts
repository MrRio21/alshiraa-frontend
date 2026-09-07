import { axiosInstance } from '@/lib/axios'
import type { AuditListParams, AuditLogsResponse } from '../types/audit.type'
import type {
  CommandCenterResponse,
  ExceptionListParams,
  ExceptionsResponse,
  SearchResponse,
  WorkloadsResponse,
} from '../types/management.type'

export const managementService = {
  getCommandCenter: async (): Promise<CommandCenterResponse> => {
    const res = await axiosInstance.get<CommandCenterResponse>('/management/command-center', {
      skipGlobalErrorHandler: true,
    })
    return res.data
  },

  getExceptions: async (params?: ExceptionListParams): Promise<ExceptionsResponse> => {
    const res = await axiosInstance.get<ExceptionsResponse>('/management/exceptions', {
      params,
      skipGlobalErrorHandler: true,
    })
    return res.data
  },

  getWorkloads: async (): Promise<WorkloadsResponse> => {
    const res = await axiosInstance.get<WorkloadsResponse>('/management/workloads', {
      skipGlobalErrorHandler: true,
    })
    return res.data
  },

  search: async (q: string): Promise<SearchResponse> => {
    const res = await axiosInstance.get<SearchResponse>('/management/search', {
      params: { q },
      skipGlobalErrorHandler: true,
    })
    return res.data
  },

  getAuditLogs: async (params?: AuditListParams): Promise<AuditLogsResponse> => {
    const res = await axiosInstance.get<AuditLogsResponse>('/management/audit-logs', {
      params,
      skipGlobalErrorHandler: true,
    })
    return res.data
  },
}
