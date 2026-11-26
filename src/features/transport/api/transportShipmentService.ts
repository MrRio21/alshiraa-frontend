import { axiosInstance } from '@/lib/axios'
import type { TransportWorkQueueItem } from '../types/transportWorkQueue.type'
import type {
  CreateTransportShipmentPayload,
  SetTransportShipmentReturnDatePayload,
  TransportShipmentContainerInput,
  UpdateTransportShipmentPayload,
} from '../types/transportShipment.type'

const ENDPOINT = '/transport/shipments'

/**
 * GLS Transport intake. Every mutation answers with the refreshed work queue
 * item, so the list and detail caches can be updated from the response.
 */
export const transportShipmentService = {
  /** Preview of the next operation number (e.g. GST0001) — reserved only on save. */
  nextNumber: async (): Promise<string> => {
    const res = await axiosInstance.get<{ transaction_number: string }>(`${ENDPOINT}/next-number`)
    return res.data.transaction_number
  },

  create: async (payload: CreateTransportShipmentPayload): Promise<TransportWorkQueueItem> => {
    const res = await axiosInstance.post<TransportWorkQueueItem>(ENDPOINT, payload)
    return res.data
  },

  update: async (
    shipmentId: number,
    payload: UpdateTransportShipmentPayload
  ): Promise<TransportWorkQueueItem> => {
    const res = await axiosInstance.patch<TransportWorkQueueItem>(`${ENDPOINT}/${shipmentId}`, payload)
    return res.data
  },

  addContainer: async (
    shipmentId: number,
    payload: TransportShipmentContainerInput
  ): Promise<TransportWorkQueueItem> => {
    const res = await axiosInstance.post<TransportWorkQueueItem>(
      `${ENDPOINT}/${shipmentId}/containers`,
      payload
    )
    return res.data
  },

  updateContainer: async (
    shipmentId: number,
    containerId: number,
    payload: Partial<TransportShipmentContainerInput>
  ): Promise<TransportWorkQueueItem> => {
    const res = await axiosInstance.patch<TransportWorkQueueItem>(
      `${ENDPOINT}/${shipmentId}/containers/${containerId}`,
      payload
    )
    return res.data
  },

  removeContainer: async (shipmentId: number, containerId: number): Promise<TransportWorkQueueItem> => {
    const res = await axiosInstance.delete<TransportWorkQueueItem>(
      `${ENDPOINT}/${shipmentId}/containers/${containerId}`
    )
    return res.data
  },

  setReturnDate: async (
    shipmentId: number,
    payload: SetTransportShipmentReturnDatePayload
  ): Promise<TransportWorkQueueItem> => {
    const res = await axiosInstance.put<TransportWorkQueueItem>(
      `${ENDPOINT}/${shipmentId}/return-date`,
      payload
    )
    return res.data
  },
} as const
