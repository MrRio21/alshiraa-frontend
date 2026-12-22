import { axiosInstance } from '@/lib/axios'
import { createTransportService } from './createTransportService'
import type { TransportVehicleAvailability } from '../types/transportAvailability.type'
import type {
  TransportVehicle,
  CreateTransportVehicleInput,
  UpdateTransportVehicleInput,
  TransportVehicleListParams,
  TransportVehicleDriverAssignment,
  TransportVehicleDriverAssignmentInput,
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
  /** Who drove the vehicle and when, newest first. */
  listDriverAssignments: async (id: number): Promise<TransportVehicleDriverAssignment[]> => {
    const res = await axiosInstance.get<TransportVehicleDriverAssignment[]>(`${ENDPOINT}/${id}/driver-assignments`)
    return res.data
  },
  createDriverAssignment: async (
    id: number,
    data: TransportVehicleDriverAssignmentInput
  ): Promise<TransportVehicleDriverAssignment> => {
    const res = await axiosInstance.post<TransportVehicleDriverAssignment>(`${ENDPOINT}/${id}/driver-assignments`, data)
    return res.data
  },
  updateDriverAssignment: async (
    id: number,
    assignmentId: number,
    data: TransportVehicleDriverAssignmentInput
  ): Promise<TransportVehicleDriverAssignment> => {
    const res = await axiosInstance.put<TransportVehicleDriverAssignment>(
      `${ENDPOINT}/${id}/driver-assignments/${assignmentId}`,
      data
    )
    return res.data
  },
  removeDriverAssignment: async (id: number, assignmentId: number): Promise<void> => {
    await axiosInstance.delete(`${ENDPOINT}/${id}/driver-assignments/${assignmentId}`)
  },
} as const
