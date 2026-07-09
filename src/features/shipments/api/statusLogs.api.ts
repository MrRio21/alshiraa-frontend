import { axiosInstance } from '@/lib/axios'
import { API_ROUTES } from '@/lib/apiConfig'
import type { StatusLog, CreateStatusLogInput } from '../types/shipment.type'

export const statusLogsApi = {
  getAll: async (shipmentId: number): Promise<StatusLog[]> => {
    const res = await axiosInstance.get<StatusLog[]>(API_ROUTES.shipments.statusLogs(shipmentId))
    return res.data
  },

  create: async (shipmentId: number, data: CreateStatusLogInput): Promise<StatusLog> => {
    const res = await axiosInstance.post<StatusLog>(
      API_ROUTES.shipments.statusLogs(shipmentId),
      data
    )
    return res.data
  },
}
