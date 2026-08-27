import { axiosInstance } from '@/lib/axios'
import { createTransportService } from './createTransportService'
import type { TransportDriverAvailability } from '../types/transportAvailability.type'
import type {
  TransportDriver,
  CreateTransportDriverInput,
  UpdateTransportDriverInput,
  TransportDriverListParams,
} from '../types/transportDriver.types'

const ENDPOINT = '/transport-drivers'

const crud = createTransportService<
  TransportDriver,
  CreateTransportDriverInput,
  UpdateTransportDriverInput,
  TransportDriverListParams
>(ENDPOINT)

export const transportDriverService = {
  ...crud,
  getAvailability: async (id: number): Promise<TransportDriverAvailability> => {
    const res = await axiosInstance.get<TransportDriverAvailability>(`${ENDPOINT}/${id}/availability`)
    return res.data
  },
} as const
