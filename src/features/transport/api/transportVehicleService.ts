import { axiosInstance } from '@/lib/axios'
import { createTransportService } from './createTransportService'
import type { TransportVehicleAvailability } from '../types/transportAvailability.type'
import type {
  TransportVehicle,
  CreateTransportVehicleInput,
  UpdateTransportVehicleInput,
  TransportVehicleListParams,
} from '../types/transportVehicle.types'

const ENDPOINT = '/transport-vehicles'

const crud = createTransportService<
  TransportVehicle,
  CreateTransportVehicleInput,
  UpdateTransportVehicleInput,
  TransportVehicleListParams
>(ENDPOINT)

export const transportVehicleService = {
  ...crud,
  getAvailability: async (id: number): Promise<TransportVehicleAvailability> => {
    const res = await axiosInstance.get<TransportVehicleAvailability>(
      `${ENDPOINT}/${id}/availability`
    )
    return res.data
  },
} as const
