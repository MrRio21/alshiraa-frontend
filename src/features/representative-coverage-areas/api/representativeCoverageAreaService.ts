import { axiosInstance } from '@/lib/axios'
import { API_ROUTES } from '@/lib/apiConfig'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  RepresentativeCoverageArea,
  RepresentativeCoverageAreaListParams,
} from '../types/representativeCoverageArea.type'

export const representativeCoverageAreaService = {
  getAll: async (
    params?: RepresentativeCoverageAreaListParams
  ): Promise<PaginatedResponse<RepresentativeCoverageArea>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<RepresentativeCoverageArea>>(
      API_ROUTES.representativeCoverageAreas,
      { params }
    )
    return normalizePaginatedResponse(res.data)
  },
}
