import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type { YardExit, YardExitDriver, YardExitPreview, CreateYardExitInput, UpdateYardExitInput } from '../types/yardExit.type'

export const yardExitService = {
  getAll: async (params?: Record<string, unknown>): Promise<PaginatedResponse<YardExit>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<YardExit>>('/yard-exits', {
      params,
    })
    return normalizePaginatedResponse(res.data)
  },

  getById: async (id: number): Promise<YardExit> => {
    const res = await axiosInstance.get<YardExit>(`/yard-exits/${id}`)
    return res.data
  },

  getByEntryId: async (entryId: number): Promise<YardExit> => {
    const res = await axiosInstance.get<YardExit>(`/yard-entries/${entryId}/exit`)
    return res.data
  },

  create: async (entryId: number, data: CreateYardExitInput): Promise<YardExit> => {
    const res = await axiosInstance.post<YardExit>(`/yard-entries/${entryId}/exit`, data)
    return res.data
  },

  /** What the exit would cost with this input; saves nothing. */
  preview: async (entryId: number, data: CreateYardExitInput): Promise<YardExitPreview> => {
    const res = await axiosInstance.post<YardExitPreview>(`/yard-entries/${entryId}/exit/preview`, data)
    return res.data
  },

  update: async (entryId: number, data: UpdateYardExitInput): Promise<YardExit> => {
    const res = await axiosInstance.put<YardExit>(`/yard-entries/${entryId}/exit`, data)
    return res.data
  },

  /** The container left; with a reason, before its cash client paid. */
  release: async (entryId: number, reason?: string): Promise<YardExit> => {
    const res = await axiosInstance.post<YardExit>(
      `/yard-entries/${entryId}/exit/${reason ? 'release-unpaid' : 'release'}`,
      reason ? { reason } : {}
    )
    return res.data
  },

  setDriver: async (entryId: number, driver: YardExitDriver): Promise<YardExit> =>
    (await axiosInstance.put<YardExit>(`/yard-entries/${entryId}/exit/driver`, driver)).data,

  /** The gate-out card, on receipt paper; only once the container left. */
  gateCardPath: (entryId: number): string => `/yard-entries/${entryId}/exit/gate-card/pdf`,

  remove: async (entryId: number): Promise<void> => {
    await axiosInstance.delete(`/yard-entries/${entryId}/exit`)
  },
}
