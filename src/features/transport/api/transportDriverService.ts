import { axiosInstance } from '@/lib/axios'
import { hasFiles, toFormData } from '@/lib/formData'
import { createTransportService } from './createTransportService'
import type { TransportDriverAvailability } from '../types/transportAvailability.type'
import type {
  TransportDriver,
  CreateTransportDriverInput,
  UpdateTransportDriverInput,
  TransportDriverFileKind,
  TransportDriverListParams,
} from '../types/transportDriver.types'

const ENDPOINT = '/transport-drivers'

const crud = createTransportService<
  TransportDriver,
  CreateTransportDriverInput,
  UpdateTransportDriverInput,
  TransportDriverListParams
>(ENDPOINT)

/** The form goes as multipart only when it carries a copy of the licence or the operating card. */
export const transportDriverService = {
  ...crud,
  create: async (data: CreateTransportDriverInput): Promise<TransportDriver> => {
    if (!hasFiles(data)) return crud.create(data)
    const res = await axiosInstance.post<TransportDriver>(ENDPOINT, toFormData(data), { timeout: 120_000 })
    return res.data
  },
  update: async (id: number, data: UpdateTransportDriverInput): Promise<TransportDriver> => {
    if (!hasFiles(data)) return crud.update(id, data)
    const res = await axiosInstance.post<TransportDriver>(`${ENDPOINT}/${id}`, toFormData(data, 'PUT'), { timeout: 120_000 })
    return res.data
  },
  filePath: (id: number, kind: TransportDriverFileKind): string => `${ENDPOINT}/${id}/files/${kind}`,
  paperFilePath: (id: number, fileId: number): string => `${ENDPOINT}/${id}/paper-files/${fileId}`,
  getAvailability: async (id: number): Promise<TransportDriverAvailability> => {
    const res = await axiosInstance.get<TransportDriverAvailability>(`${ENDPOINT}/${id}/availability`)
    return res.data
  },
} as const
