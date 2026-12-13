import { axiosInstance } from '@/lib/axios'
import { normalizePaginatedResponse, type LaravelPaginatedPayload } from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  DepreciationPreview,
  DepreciationRun,
  FixedAsset,
  FixedAssetCategory,
  FixedAssetListParams,
  FixedAssetUpdateInput,
  OpeningAssetInput,
} from '../types/fixedAsset.type'

const BASE = '/accounting/fixed-assets'
const RUNS = '/accounting/depreciation-runs'

/** Fixed assets (bought on a purchase invoice line or entered as an opening balance) and the monthly depreciation run. */
export const fixedAssetsService = {
  categories: async (): Promise<FixedAssetCategory[]> => {
    const res = await axiosInstance.get<FixedAssetCategory[]>('/accounting/fixed-asset-categories')
    return res.data
  },

  list: async (params?: FixedAssetListParams): Promise<PaginatedResponse<FixedAsset>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<FixedAsset>>(BASE, { params })
    return normalizePaginatedResponse(res.data)
  },

  get: async (id: number): Promise<FixedAsset> => {
    const res = await axiosInstance.get<FixedAsset>(`${BASE}/${id}`)
    return res.data
  },

  addOpening: async (data: OpeningAssetInput): Promise<FixedAsset> => {
    const res = await axiosInstance.post<FixedAsset>(BASE, data)
    return res.data
  },

  update: async (id: number, data: FixedAssetUpdateInput): Promise<FixedAsset> => {
    const res = await axiosInstance.put<FixedAsset>(`${BASE}/${id}`, data)
    return res.data
  },

  cancel: async (id: number): Promise<FixedAsset> => {
    const res = await axiosInstance.post<FixedAsset>(`${BASE}/${id}/cancel`)
    return res.data
  },

  runs: async (): Promise<DepreciationRun[]> => {
    const res = await axiosInstance.get<DepreciationRun[]>(RUNS)
    return res.data
  },

  preview: async (): Promise<DepreciationPreview> => {
    const res = await axiosInstance.get<DepreciationPreview>(`${RUNS}/preview`)
    return res.data
  },

  run: async (): Promise<DepreciationRun> => {
    const res = await axiosInstance.post<DepreciationRun>(RUNS)
    return res.data
  },

  cancelRun: async (id: number, reason: string): Promise<DepreciationRun> => {
    const res = await axiosInstance.post<DepreciationRun>(`${RUNS}/${id}/cancel`, { reason })
    return res.data
  },
}
