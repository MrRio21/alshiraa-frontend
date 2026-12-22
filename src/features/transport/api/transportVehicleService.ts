import { axiosInstance } from '@/lib/axios'
import { hasFiles, toFormData } from '@/lib/formData'
import { createTransportService } from './createTransportService'
import type { TransportVehicleAvailability } from '../types/transportAvailability.type'
import type {
  TransportVehicle,
  CreateTransportVehicleInput,
  UpdateTransportVehicleInput,
  TransportVehicleFileKind,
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

/** The form goes as multipart only when it carries a file. */
export const transportVehicleService = {
  ...crud,
  create: async (data: CreateTransportVehicleInput): Promise<TransportVehicle> => {
    if (!hasFiles(data)) return crud.create(data)
    const res = await axiosInstance.post<TransportVehicle>(ENDPOINT, toFormData(data), { timeout: 120_000 })
    return res.data
  },
  update: async (id: number, data: UpdateTransportVehicleInput): Promise<TransportVehicle> => {
    if (!hasFiles(data)) return crud.update(id, data)
    const res = await axiosInstance.post<TransportVehicle>(`${ENDPOINT}/${id}`, toFormData(data, 'PUT'), { timeout: 120_000 })
    return res.data
  },
  filePath: (id: number, kind: TransportVehicleFileKind): string => `${ENDPOINT}/${id}/files/${kind}`,
  paperFilePath: (id: number, fileId: number): string => `${ENDPOINT}/${id}/paper-files/${fileId}`,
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
