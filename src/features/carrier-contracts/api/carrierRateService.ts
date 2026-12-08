import { axiosInstance } from '@/lib/axios'
import { normalizePaginatedResponse, type LaravelPaginatedPayload } from '@/lib/normalizePagination'
import type { PaginatedResponse, PaginationParams } from '@/types/api.type'

export type CarrierRateKind = 'transport-rates' | 'service-rates'

/** Nested rates of a carrier contract: `/carrier-contracts/{id}/{kind}`. */
export function carrierRateService<TRate, TInput>(kind: CarrierRateKind) {
  const base = (contractId: number) => `/carrier-contracts/${contractId}/${kind}`

  return {
    getAll: async (contractId: number, params?: PaginationParams): Promise<PaginatedResponse<TRate>> => {
      const res = await axiosInstance.get<LaravelPaginatedPayload<TRate>>(base(contractId), {
        params: { status: 'all', ...params },
      })
      return normalizePaginatedResponse(res.data)
    },
    create: async (contractId: number, data: TInput): Promise<TRate> =>
      (await axiosInstance.post<TRate>(base(contractId), data)).data,
    update: async (contractId: number, rateId: number, data: Partial<TInput>): Promise<TRate> =>
      (await axiosInstance.put<TRate>(`${base(contractId)}/${rateId}`, data)).data,
    remove: async (contractId: number, rateId: number): Promise<void> => {
      await axiosInstance.delete(`${base(contractId)}/${rateId}`)
    },
  }
}
