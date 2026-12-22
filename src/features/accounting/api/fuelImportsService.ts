import { axiosInstance } from '@/lib/axios'
import { normalizePaginatedResponse, type LaravelPaginatedPayload } from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  FuelImport,
  FuelImportLine,
  FuelImportListParams,
  FuelImportUploadInput,
  FuelLineInput,
  FuelLineListParams,
} from '../types/fuelImport.type'

const BASE = '/accounting/fuel-imports'

/** Fuel card statements (كشوف الوقود): upload, review, confirm, cancel. */
export const fuelImportsService = {
  list: async (params?: FuelImportListParams): Promise<PaginatedResponse<FuelImport>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<FuelImport>>(BASE, { params })
    return normalizePaginatedResponse(res.data)
  },

  get: async (id: number): Promise<FuelImport> => {
    const res = await axiosInstance.get<FuelImport>(`${BASE}/${id}`)
    return res.data
  },

  lines: async (id: number, params?: FuelLineListParams): Promise<PaginatedResponse<FuelImportLine>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<FuelImportLine>>(`${BASE}/${id}/lines`, { params })
    return normalizePaginatedResponse(res.data)
  },

  upload: async (data: FuelImportUploadInput): Promise<FuelImport> => {
    const form = new FormData()
    form.append('file', data.file)
    form.append('supplier_id', String(data.supplier_id))
    form.append('expense_account_id', String(data.expense_account_id))
    const res = await axiosInstance.post<FuelImport>(BASE, form, { timeout: 120_000 })
    return res.data
  },

  updateLine: async (id: number, lineId: number, data: FuelLineInput): Promise<FuelImportLine> => {
    const res = await axiosInstance.patch<FuelImportLine>(`${BASE}/${id}/lines/${lineId}`, data)
    return res.data
  },

  rematch: async (id: number): Promise<FuelImport> => {
    const res = await axiosInstance.post<FuelImport>(`${BASE}/${id}/rematch`)
    return res.data
  },

  confirm: async (id: number): Promise<FuelImport> => {
    const res = await axiosInstance.post<FuelImport>(`${BASE}/${id}/confirm`, {}, { timeout: 120_000 })
    return res.data
  },

  cancel: async (id: number): Promise<FuelImport> => {
    const res = await axiosInstance.post<FuelImport>(`${BASE}/${id}/cancel`)
    return res.data
  },

  remove: async (id: number): Promise<void> => {
    await axiosInstance.delete(`${BASE}/${id}`)
  },

  filePath: (id: number): string => `${BASE}/${id}/file`,
}
