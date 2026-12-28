import { axiosInstance } from '@/lib/axios'
import { extractListSummary, normalizePaginatedResponse, type LaravelPaginatedPayload } from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type { PartyType } from '../types/serviceExpense.type'
import type {
  BillableTrip,
  BillableTripParams,
  PurchaseInvoice,
  PurchaseInvoiceDetailsInput,
  PurchaseInvoiceInput,
  PurchaseInvoiceListParams,
  PurchaseInvoiceNoteInput,
  PurchaseInvoiceSummary,
  PurchasePaymentTerms,
} from '../types/purchaseInvoice.type'

const BASE = '/accounting/purchase-invoices'

/** What both sides do with a purchase invoice; each side has its own address. */
const purchaseDocuments = (BASE: string) => ({
  list: async (params?: PurchaseInvoiceListParams): Promise<PaginatedResponse<PurchaseInvoice> & { summary: PurchaseInvoiceSummary | null }> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<PurchaseInvoice>>(BASE, { params })
    return { ...normalizePaginatedResponse(res.data), summary: extractListSummary<PurchaseInvoiceSummary>(res.data) }
  },

  get: async (id: number): Promise<PurchaseInvoice> => {
    const res = await axiosInstance.get<PurchaseInvoice>(`${BASE}/${id}`)
    return res.data
  },

  /** Data outside the entry only: supplier invoice number/date, description, due date (credit). */
  updateDetails: async (id: number, data: PurchaseInvoiceDetailsInput): Promise<PurchaseInvoice> => {
    const res = await axiosInstance.patch<PurchaseInvoice>(`${BASE}/${id}/details`, data)
    return res.data
  },

  /** Issued invoices are never edited: a reduction / addition note changes them. */
  addNote: async (id: number, data: PurchaseInvoiceNoteInput): Promise<PurchaseInvoice> => {
    const res = await axiosInstance.post<PurchaseInvoice>(`${BASE}/${id}/notes`, data)
    return res.data
  },

  /** Cancelling issues an automatic reduction note for what is left. */
  cancel: async (id: number, reason: string | null = null): Promise<PurchaseInvoice> => {
    const res = await axiosInstance.post<PurchaseInvoice>(`${BASE}/${id}/cancel`, { reason })
    return res.data
  },
})

/** Purchase invoices from carriers (trip lines) and general suppliers. */
export const purchaseInvoicesService = {
  ...purchaseDocuments(BASE),

  billableTrips: async (params: BillableTripParams): Promise<BillableTrip[]> => {
    const res = await axiosInstance.get<BillableTrip[]>(`${BASE}/billable-trips`, { params })
    return res.data
  },

  add: async (data: PurchaseInvoiceInput): Promise<PurchaseInvoice> => {
    const res = await axiosInstance.post<PurchaseInvoice>(BASE, data, { timeout: 60_000 })
    return res.data
  },

  /** Suggested credit days: carrier contract, else the supplier's credit days, else cash (same day). */
  paymentTerms: async (params: { party_type: PartyType; party_id: number; invoice_date: string }): Promise<PurchasePaymentTerms> => {
    const res = await axiosInstance.get<PurchasePaymentTerms>(`${BASE}/payment-terms`, { params })
    return res.data
  },
}

const YARDS = '/accounting/yard-purchases'

/** Suppliers' invoices to the yards. */
export const yardPurchasesService = {
  ...purchaseDocuments(YARDS),

  add: async ({ party_id: supplierId, ...data }: PurchaseInvoiceInput): Promise<PurchaseInvoice> => {
    const res = await axiosInstance.post<PurchaseInvoice>(YARDS, { ...data, party_type: undefined, supplier_id: supplierId }, { timeout: 60_000 })
    return res.data
  },

  /** Suggested credit days: the supplier's, else cash (same day). */
  paymentTerms: async (params: { party_type: PartyType; party_id: number; invoice_date: string }): Promise<PurchasePaymentTerms> => {
    const res = await axiosInstance.get<PurchasePaymentTerms>(`${YARDS}/payment-terms`, { params: { party_id: params.party_id, invoice_date: params.invoice_date } })
    return res.data
  },
}
