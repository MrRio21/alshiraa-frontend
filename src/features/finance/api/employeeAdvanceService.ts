import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  CreateEmployeeAdvancePayload,
  EmployeeAdvance,
  EmployeeAdvanceListParams,
  SettleEmployeeAdvancePayload,
} from '../types/employeeAdvance.type'

export const employeeAdvanceService = {
  list: async (
    params?: EmployeeAdvanceListParams,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaginatedResponse<EmployeeAdvance>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<EmployeeAdvance>>(
      '/employee-advances',
      { params, skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    return normalizePaginatedResponse(res.data)
  },

  getById: async (id: number): Promise<EmployeeAdvance> => {
    const res = await axiosInstance.get<EmployeeAdvance>(`/employee-advances/${id}`, {
      skipGlobalErrorHandler: true,
    })
    return res.data
  },

  create: async (
    payload: CreateEmployeeAdvancePayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<EmployeeAdvance> => {
    const res = await axiosInstance.post<EmployeeAdvance>('/employee-advances', payload, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return res.data
  },

  settle: async (
    id: number,
    payload: SettleEmployeeAdvancePayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<EmployeeAdvance> => {
    const res = await axiosInstance.post<EmployeeAdvance>(
      `/employee-advances/${id}/settle`,
      payload,
      { skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    return res.data
  },
}
