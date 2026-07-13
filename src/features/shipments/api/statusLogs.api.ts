import { axiosInstance } from '@/lib/axios'
import { extractApiEntity } from '@/lib/extractApiEntity'
import { API_ROUTES } from '@/lib/apiConfig'
import { normalizeListResponse } from '@/lib/normalizePagination'
import type { StatusLog, CreateStatusLogInput } from '../types/shipment.type'

export const statusLogsApi = {
  getAll: async (shipmentId: number): Promise<StatusLog[]> => {
    const res = await axiosInstance.get(API_ROUTES.shipments.statusLogs(shipmentId))
    return normalizeListResponse<StatusLog>(res.data)
  },

  create: async (shipmentId: number, data: CreateStatusLogInput): Promise<StatusLog> => {
    const res = await axiosInstance.post<StatusLog>(
      API_ROUTES.shipments.statusLogs(shipmentId),
      data
    )
    return extractApiEntity<StatusLog>(res.data)
  },
}
