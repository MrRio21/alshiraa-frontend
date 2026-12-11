import { axiosInstance } from '@/lib/axios'
import { normalizePaginatedResponse, type LaravelPaginatedPayload } from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  BillableTrip,
  BillableTripParams,
  PurchaseInvoice,
  PurchaseInvoiceInput,
  PurchaseInvoiceListParams,
} from '../types/purchaseInvoice.type'

const BASE = '/accounting/purchase-invoices'

/** Purchase invoices from carriers (trip lines) and general suppliers. */
export const purchaseInvoicesService = {
  list: async (params?: PurchaseInvoiceListParams): Promise<PaginatedResponse<PurchaseInvoice>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<PurchaseInvoice>>(BASE, { params })
    return normalizePaginatedResponse(res.data)
  },

  get: async (id: number): Promise<PurchaseInvoice> => {
    const res = await axiosInstance.get<PurchaseInvoice>(`${BASE}/${id}`)
    return res.data
  },

  billableTrips: async (params: BillableTripParams): Promise<BillableTrip[]> => {
    const res = await axiosInstance.get<BillableTrip[]>(`${BASE}/billable-trips`, { params })
    return res.data
  },

  add: async (data: PurchaseInvoiceInput): Promise<PurchaseInvoice> => {
    const res = await axiosInstance.post<PurchaseInvoice>(BASE, data, { timeout: 60_000 })
    return res.data
  },

  update: async (id: number, data: PurchaseInvoiceInput): Promise<PurchaseInvoice> => {
    const res = await axiosInstance.put<PurchaseInvoice>(`${BASE}/${id}`, data, { timeout: 60_000 })
    return res.data
  },

  cancel: async (id: number): Promise<PurchaseInvoice> => {
    const res = await axiosInstance.post<PurchaseInvoice>(`${BASE}/${id}/cancel`)
    return res.data
  },
}
