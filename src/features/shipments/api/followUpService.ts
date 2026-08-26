import axios from 'axios'
import { axiosInstance } from '@/lib/axios'
import type {
  FollowUpDeliveryOrder,
  ShipmentFollowUp,
  UpdateFollowUpDeliveryOrderInput,
  UpdateShipmentFollowUpInput,
} from '../types/followUp.type'

function base(shipmentId: number) {
  return `/shipments/${shipmentId}`
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function unwrapResource<T>(raw: unknown, identityKey: string): T {
  if (!isRecord(raw)) return raw as T
  if (identityKey in raw) return raw as T
  const nested = raw.data
  if (isRecord(nested) && identityKey in nested) return nested as T
  return raw as T
}

export const followUpService = {
  get: async (shipmentId: number): Promise<ShipmentFollowUp> => {
    const res = await axiosInstance.get<ShipmentFollowUp>(`${base(shipmentId)}/follow-up`, {
      skipGlobalErrorHandler: true,
    })
    return unwrapResource<ShipmentFollowUp>(res.data, 'shipment_id')
  },

  update: async (
    shipmentId: number,
    data: UpdateShipmentFollowUpInput
  ): Promise<ShipmentFollowUp> => {
    const res = await axiosInstance.put<ShipmentFollowUp>(`${base(shipmentId)}/follow-up`, data, {
      skipGlobalErrorHandler: true,
    })
    return unwrapResource<ShipmentFollowUp>(res.data, 'shipment_id')
  },

  getDeliveryOrder: async (shipmentId: number): Promise<FollowUpDeliveryOrder | null> => {
    try {
      const res = await axiosInstance.get<FollowUpDeliveryOrder>(
        `${base(shipmentId)}/follow-up/delivery-order`,
        { skipGlobalErrorHandler: true }
      )
      return unwrapResource<FollowUpDeliveryOrder>(res.data, 'shipment_id')
    } catch (error) {
      if (
        axios.isAxiosError(error) &&
        (error.response?.status === 400 || error.response?.status === 404)
      ) {
        return null
      }
      throw error
    }
  },

  updateDeliveryOrder: async (
    shipmentId: number,
    data: UpdateFollowUpDeliveryOrderInput
  ): Promise<FollowUpDeliveryOrder> => {
    const res = await axiosInstance.put<FollowUpDeliveryOrder>(
      `${base(shipmentId)}/follow-up/delivery-order`,
      data,
      { skipGlobalErrorHandler: true }
    )
    return unwrapResource<FollowUpDeliveryOrder>(res.data, 'shipment_id')
  },
}
