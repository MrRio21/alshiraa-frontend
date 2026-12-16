import { axiosInstance } from '@/lib/axios'
import { extractListSummary, normalizePaginatedResponse, type LaravelPaginatedPayload } from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  DepreciationPreview,
  DepreciationRun,
  FixedAsset,
  FixedAssetCategory,
  FixedAssetDisposal,
  FixedAssetDisposalInput,
  FixedAssetDisposalPreview,
  FixedAssetListParams,
  FixedAssetSummary,
  FixedAssetUpdateInput,
  OpeningAssetInput,
} from '../types/fixedAsset.type'

const BASE = '/accounting/fixed-assets'
const RUNS = '/accounting/depreciation-runs'
const DISPOSALS = '/accounting/fixed-asset-disposals'

/** Multipart body (the attachment is optional). */
function disposalForm(data: FixedAssetDisposalInput): FormData {
  const form = new FormData()
  form.append('type', data.type)
  form.append('disposal_date', data.disposal_date)
  if (data.type === 'sale') {
    form.append('cash_account_id', String(data.cash_account_id ?? ''))
    form.append('price', data.price ?? '')
    form.append('is_taxable', data.is_taxable ? '1' : '0')
    if (data.buyer_name) form.append('buyer_name', data.buyer_name)
  }
  if (data.reference) form.append('reference', data.reference)
  if (data.description) form.append('description', data.description)
  if (data.attachment) form.append('attachment', data.attachment)
  return form
}

/** Fixed assets (bought on a purchase invoice line or entered as an opening balance) and the monthly depreciation run. */
export const fixedAssetsService = {
  categories: async (): Promise<FixedAssetCategory[]> => {
    const res = await axiosInstance.get<FixedAssetCategory[]>('/accounting/fixed-asset-categories')
    return res.data
  },

  list: async (params?: FixedAssetListParams): Promise<PaginatedResponse<FixedAsset> & { summary: FixedAssetSummary | null }> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<FixedAsset>>(BASE, { params })
    return { ...normalizePaginatedResponse(res.data), summary: extractListSummary<FixedAssetSummary>(res.data) }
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

  disposalPreview: async (id: number, disposalDate: string): Promise<FixedAssetDisposalPreview> => {
    const res = await axiosInstance.get<FixedAssetDisposalPreview>(`${BASE}/${id}/disposal-preview`, { params: { disposal_date: disposalDate } })
    return res.data
  },

  dispose: async (id: number, data: FixedAssetDisposalInput): Promise<FixedAssetDisposal> => {
    const res = await axiosInstance.post<FixedAssetDisposal>(`${BASE}/${id}/dispose`, disposalForm(data), { timeout: 60_000 })
    return res.data
  },

  cancelDisposal: async (id: number, reason: string): Promise<FixedAssetDisposal> => {
    const res = await axiosInstance.post<FixedAssetDisposal>(`${DISPOSALS}/${id}/cancel`, { reason })
    return res.data
  },

  disposalPdfPath: (id: number): string => `${DISPOSALS}/${id}/pdf`,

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
