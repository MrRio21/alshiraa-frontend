import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  ChangeDepartmentStatusInput,
  CreateDepartmentInput,
  Department,
  DepartmentListParams,
  UpdateDepartmentInput,
} from '../types/department.type'

const BASE = '/departments'

export const departmentService = {
  getAll: async (
    params?: DepartmentListParams,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaginatedResponse<Department>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<Department>>(BASE, {
      params,
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return normalizePaginatedResponse(res.data)
  },

  getById: async (id: number): Promise<Department> => {
    const res = await axiosInstance.get<Department>(`${BASE}/${id}`)
    return res.data
  },

  create: async (data: CreateDepartmentInput): Promise<Department> => {
    const res = await axiosInstance.post<Department>(BASE, data)
    return res.data
  },

  update: async (id: number, data: UpdateDepartmentInput): Promise<Department> => {
    const res = await axiosInstance.put<Department>(`${BASE}/${id}`, data)
    return res.data
  },

  changeStatus: async (id: number, data: ChangeDepartmentStatusInput): Promise<Department> => {
    const res = await axiosInstance.patch<Department>(`${BASE}/${id}/status`, data)
    return res.data
  },
}
