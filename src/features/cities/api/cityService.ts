import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  City,
  CityListParams,
  CreateCityInput,
  UpdateCityInput,
} from '../types/city.type'

export const cityService = {
  getAll: async (params?: CityListParams): Promise<PaginatedResponse<City>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<City>>('/cities', { params })
    return normalizePaginatedResponse(res.data)
  },

  getById: async (id: number): Promise<City> => {
    const res = await axiosInstance.get<City>(`/cities/${id}`)
    return res.data
  },

  create: async (data: CreateCityInput): Promise<City> => {
    const res = await axiosInstance.post<City>('/cities', data)
    return res.data
  },

  update: async (id: number, data: UpdateCityInput): Promise<City> => {
    const res = await axiosInstance.put<City>(`/cities/${id}`, data)
    return res.data
  },

  remove: async (id: number): Promise<void> => {
    await axiosInstance.delete(`/cities/${id}`)
  },
}
