import { axiosInstance } from '@/lib/axios'
import { normalizePaginatedResponse, type LaravelPaginatedPayload } from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  AccountingServiceListParams,
  AccountingShipment,
  AccountingShipmentDetail,
  AccountingShipmentListParams,
  ShipmentServiceItem,
  ShipmentServiceItemInput,
} from '../types/shipmentService.type'

const BASE = '/accounting/shipments'

/** Accounting: shipments and the services billed on them. */
export const shipmentServicesService = {
  shipments: async (params?: AccountingShipmentListParams): Promise<PaginatedResponse<AccountingShipment>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<AccountingShipment>>(BASE, { params })
    return normalizePaginatedResponse(res.data)
  },

  /** Services on every shipment, newest first. */
  list: async (params?: AccountingServiceListParams): Promise<PaginatedResponse<ShipmentServiceItem>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ShipmentServiceItem>>('/accounting/services', {
      params: { ...params, with_deleted: params?.with_deleted ? 1 : undefined },
    })
    return normalizePaginatedResponse(res.data)
  },

  shipment: async (shipmentId: number): Promise<AccountingShipmentDetail> => {
    const res = await axiosInstance.get<AccountingShipmentDetail>(`${BASE}/${shipmentId}`)
    return res.data
  },

  items: async (shipmentId: number): Promise<ShipmentServiceItem[]> => {
    const res = await axiosInstance.get<ShipmentServiceItem[]>(`${BASE}/${shipmentId}/services`)
    return res.data
  },

  contractPrice: async (shipmentId: number, serviceId: number): Promise<string> => {
    const res = await axiosInstance.get<{ contract_price: string }>(`${BASE}/${shipmentId}/services/price`, {
      params: { service_id: serviceId },
      skipGlobalErrorHandler: true,
    })
    return res.data.contract_price
  },

  add: async (shipmentId: number, data: ShipmentServiceItemInput): Promise<ShipmentServiceItem> => {
    const res = await axiosInstance.post<ShipmentServiceItem>(`${BASE}/${shipmentId}/services`, data)
    return res.data
  },

  update: async (shipmentId: number, itemId: number, data: ShipmentServiceItemInput): Promise<ShipmentServiceItem> => {
    const res = await axiosInstance.put<ShipmentServiceItem>(`${BASE}/${shipmentId}/services/${itemId}`, data)
    return res.data
  },

  remove: async (shipmentId: number, itemId: number): Promise<void> => {
    await axiosInstance.delete(`${BASE}/${shipmentId}/services/${itemId}`)
  },
}
