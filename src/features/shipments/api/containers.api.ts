import { axiosInstance } from '@/lib/axios'
import { extractApiEntity } from '@/lib/extractApiEntity'
import { API_ROUTES } from '@/lib/apiConfig'
import { normalizeListResponse } from '@/lib/normalizePagination'
import type {
  Container,
  CreateContainerInput,
  UpdateContainerInput,
} from '../types/shipment.type'

export const containersApi = {
  getAll: async (shipmentId: number): Promise<Container[]> => {
    const res = await axiosInstance.get(API_ROUTES.shipments.containers(shipmentId))
    return normalizeListResponse<Container>(res.data)
  },

  getById: async (shipmentId: number, containerId: number): Promise<Container> => {
    const res = await axiosInstance.get<Container>(
      API_ROUTES.shipments.container(shipmentId, containerId)
    )
    return res.data
  },

  create: async (shipmentId: number, data: CreateContainerInput): Promise<Container> => {
    const res = await axiosInstance.post<Container>(
      API_ROUTES.shipments.containers(shipmentId),
      data
    )
    return extractApiEntity<Container>(res.data)
  },

  update: async (
    shipmentId: number,
    containerId: number,
    data: UpdateContainerInput
  ): Promise<Container> => {
    const res = await axiosInstance.put<Container>(
      API_ROUTES.shipments.container(shipmentId, containerId),
      data
    )
    return res.data
  },

  remove: async (shipmentId: number, containerId: number): Promise<void> => {
    await axiosInstance.delete(API_ROUTES.shipments.container(shipmentId, containerId))
  },
}
