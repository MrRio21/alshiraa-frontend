import { axiosInstance } from '@/lib/axios'
import type {
  TransportTripStep,
  TransportTripStepInput,
  TransportTripStepListParams,
  TripStepRole,
} from '../types/transportTripStep.type'

const ENDPOINT = '/transport-trip-steps'

/** Configurable trip steps — the whole ordered list comes back in one call. */
export const transportTripStepService = {
  getAll: async (params?: TransportTripStepListParams): Promise<TransportTripStep[]> => {
    const res = await axiosInstance.get<TransportTripStep[]>(ENDPOINT, { params })
    return res.data
  },

  roleOptions: async (): Promise<TripStepRole[]> => {
    const res = await axiosInstance.get<TripStepRole[]>(`${ENDPOINT}/role-options`)
    return res.data
  },

  create: async (data: TransportTripStepInput): Promise<TransportTripStep> => {
    const res = await axiosInstance.post<TransportTripStep>(ENDPOINT, data)
    return res.data
  },

  update: async (id: number, data: Partial<TransportTripStepInput>): Promise<TransportTripStep> => {
    const res = await axiosInstance.patch<TransportTripStep>(`${ENDPOINT}/${id}`, data)
    return res.data
  },

  changeStatus: async (id: number, isActive: boolean): Promise<TransportTripStep> => {
    const res = await axiosInstance.patch<TransportTripStep>(`${ENDPOINT}/${id}/status`, {
      is_active: isActive,
    })
    return res.data
  },

  reorder: async (ids: number[]): Promise<TransportTripStep[]> => {
    const res = await axiosInstance.put<TransportTripStep[]>(`${ENDPOINT}/reorder`, { ids })
    return res.data
  },

  remove: async (id: number): Promise<void> => {
    await axiosInstance.delete(`${ENDPOINT}/${id}`)
  },
} as const
