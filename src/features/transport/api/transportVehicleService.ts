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
} as const
