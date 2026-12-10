import { axiosInstance } from '@/lib/axios'
import { normalizePaginatedResponse, type LaravelPaginatedPayload } from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  PartyOption,
  PartyType,
  PaymentVoucherInput,
  PurchaseInvoiceInput,
  ServiceExpense,
  ServiceExpenseListParams,
} from '../types/serviceExpense.type'

const BASE = '/accounting'

/** Purchase invoices and payment vouchers on a shipment service. */
export const serviceExpensesService = {
  /** Active expenses on every service, newest first. */
  all: async (params?: ServiceExpenseListParams): Promise<PaginatedResponse<ServiceExpense>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ServiceExpense>>(`${BASE}/expenses`, { params })
    return normalizePaginatedResponse(res.data)
  },

  list: async (itemId: number): Promise<ServiceExpense[]> => {
    const res = await axiosInstance.get<ServiceExpense[]>(`${BASE}/services/${itemId}/expenses`)
    return res.data
  },

  addInvoice: async (itemId: number, data: PurchaseInvoiceInput): Promise<ServiceExpense> => {
    const res = await axiosInstance.post<ServiceExpense>(`${BASE}/services/${itemId}/expenses/purchase-invoices`, data)
    return res.data
  },

  addVoucher: async (itemId: number, data: PaymentVoucherInput): Promise<ServiceExpense> => {
    const res = await axiosInstance.post<ServiceExpense>(`${BASE}/services/${itemId}/expenses/payment-vouchers`, data)
    return res.data
  },

  update: async (expenseId: number, data: PurchaseInvoiceInput | PaymentVoucherInput): Promise<ServiceExpense> => {
    const res = await axiosInstance.put<ServiceExpense>(`${BASE}/expenses/${expenseId}`, data)
    return res.data
  },

  cancel: async (expenseId: number): Promise<ServiceExpense> => {
    const res = await axiosInstance.post<ServiceExpense>(`${BASE}/expenses/${expenseId}/cancel`)
    return res.data
  },

  taxSettings: async (): Promise<{ purchase_tax_rate: number; vat_registered: boolean }> => {
    const res = await axiosInstance.get<{ purchase_tax_rate: number; vat_registered: boolean }>(`${BASE}/expense-settings`)
    return res.data
  },

  parties: async (type: PartyType): Promise<PartyOption[]> => {
    const res = await axiosInstance.get<PartyOption[]>(`${BASE}/expense-parties/options`, { params: { type } })
    return res.data
  },
}
