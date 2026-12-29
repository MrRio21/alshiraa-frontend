import { axiosInstance } from '@/lib/axios'
import type { AccountOption } from '../types/account.type'
import { extractListSummary, normalizePaginatedResponse, type LaravelPaginatedPayload } from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type { PartyType } from '../types/serviceExpense.type'
import type {
  DriverStatement,
  OpenInvoice,
  PartyAdvance,
  PayableAdvance,
  PaymentVoucher,
  PaymentVoucherInput,
  PaymentVoucherListParams,
  PaymentVoucherSummary,
  PaymentVoucherType,
  VoucherPartyOption,
} from '../types/paymentVoucher.type'
import type { PaySlip } from '../types/paySlip.type'

const BASE = '/accounting/payment-vouchers'

/** Multipart body: scalar fields, allocations[i][…], optional attachment. */
function toForm(data: PaymentVoucherInput): FormData {
  const form = new FormData()
  const { allocations, attachment, remove_attachment: removeAttachment, ...fields } = data
  Object.entries(fields).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') form.append(key, String(value))
  })
  ;(allocations ?? []).forEach((allocation, index) => {
    form.append(`allocations[${index}][purchase_invoice_id]`, String(allocation.purchase_invoice_id))
    form.append(`allocations[${index}][amount]`, String(allocation.amount))
  })
  if (attachment) form.append('attachment', attachment)
  if (removeAttachment) form.append('remove_attachment', '1')
  return form
}

/** What both sides do with a voucher; each side has its own address. */
const voucherDocuments = (BASE: string) => ({
  list: async (params?: PaymentVoucherListParams): Promise<PaginatedResponse<PaymentVoucher> & { summary: PaymentVoucherSummary | null }> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<PaymentVoucher>>(BASE, { params })
    return { ...normalizePaginatedResponse(res.data), summary: extractListSummary<PaymentVoucherSummary>(res.data) }
  },

  get: async (id: number): Promise<PaymentVoucher> => {
    const res = await axiosInstance.get<PaymentVoucher>(`${BASE}/${id}`)
    return res.data
  },

  add: async (data: PaymentVoucherInput): Promise<PaymentVoucher> => {
    const res = await axiosInstance.post<PaymentVoucher>(BASE, toForm(data), { timeout: 60_000 })
    return res.data
  },

  /** POST (multipart) so a new attachment can travel with the edit. Type and party are fixed. */
  update: async (id: number, data: PaymentVoucherInput): Promise<PaymentVoucher> => {
    const fixed = ['type', 'yard_id', 'carrier_id', 'supplier_id', 'employee_id', 'driver_id', 'client_id', 'employee_advance_id']
    const rest = Object.fromEntries(Object.entries(data).filter(([key]) => !fixed.includes(key))) as PaymentVoucherInput
    const res = await axiosInstance.post<PaymentVoucher>(`${BASE}/${id}`, toForm(rest), { timeout: 60_000 })
    return res.data
  },

  /** Moves part of a payment's on-account money onto one invoice. */
  allocate: async (voucherId: number, data: { purchase_invoice_id: number; amount: number }): Promise<PaymentVoucher> => {
    const res = await axiosInstance.post<PaymentVoucher>(`${BASE}/${voucherId}/allocate`, data)
    return res.data
  },

  cancel: async (id: number): Promise<PaymentVoucher> => {
    const res = await axiosInstance.post<PaymentVoucher>(`${BASE}/${id}/cancel`)
    return res.data
  },

  attachmentPath: (id: number): string => `${BASE}/${id}/attachment`,

  /** The pay slip of a salary or driver settlement voucher. */
  slip: async (id: number): Promise<PaySlip> => {
    const res = await axiosInstance.get<PaySlip>(`${BASE}/${id}/slip`)
    return res.data
  },

  slipPdfPath: (id: number): string => `${BASE}/${id}/slip/pdf`,
})

/** Payment vouchers (سند صرف): every cash out, one permission per type. */
export const paymentVouchersService = {
  ...voucherDocuments(BASE),

  types: async (): Promise<PaymentVoucherType[]> => {
    const res = await axiosInstance.get<PaymentVoucherType[]>(`${BASE}/types`)
    return res.data
  },

  openInvoices: async (partyType: PartyType, partyId: number, voucherId?: number | null): Promise<OpenInvoice[]> => {
    const res = await axiosInstance.get<OpenInvoice[]>(`${BASE}/open-invoices`, {
      params: { party_type: partyType, party_id: partyId, voucher_id: voucherId ?? undefined },
    })
    return res.data
  },

  driverStatement: async (driverId: number, voucherId?: number | null): Promise<DriverStatement> => {
    const res = await axiosInstance.get<DriverStatement>(`${BASE}/driver-statement`, {
      params: { driver_id: driverId, voucher_id: voucherId ?? undefined },
    })
    return res.data
  },

  parties: async (type: 'salary' | 'driver'): Promise<VoucherPartyOption[]> => {
    const res = await axiosInstance.get<VoucherPartyOption[]>(`${BASE}/parties`, { params: { type } })
    return res.data
  },

  /** HR advance requests waiting for payment. */
  payableAdvances: async (): Promise<PayableAdvance[]> => {
    const res = await axiosInstance.get<PayableAdvance[]>(`${BASE}/payable-advances`)
    return res.data
  },

  /** Expense accounts a general expense may debit (the ones with their own screen left out). */
  expenseAccounts: async (): Promise<AccountOption[]> => {
    const res = await axiosInstance.get<AccountOption[]>(`${BASE}/expense-accounts`)
    return res.data
  },

  /** Payments of a carrier / supplier with money on account, oldest first. */
  advances: async (partyType: PartyType, partyId: number): Promise<PartyAdvance[]> => {
    const res = await axiosInstance.get<PartyAdvance[]>(`${BASE}/advances`, { params: { party_type: partyType, party_id: partyId } })
    return res.data
  },
}

const YARDS = '/accounting/yard-vouchers'

/** The yards' vouchers: expenses, supplier payments, deposit refunds, and their employees' pay. */
export const yardVouchersService = {
  ...voucherDocuments(YARDS),

  /** The yard's HR advance requests waiting for payment. */
  payableAdvances: async (yardId: number): Promise<PayableAdvance[]> => {
    const res = await axiosInstance.get<PayableAdvance[]>(`${YARDS}/payable-advances`, { params: { yard_id: yardId } })
    return res.data
  },

  /** What the yard still owes a supplier. */
  openInvoices: async (yardId: number, supplierId: number, voucherId?: number | null): Promise<OpenInvoice[]> => {
    const res = await axiosInstance.get<OpenInvoice[]>(`${YARDS}/open-invoices`, {
      params: { yard_id: yardId, party_id: supplierId, voucher_id: voucherId ?? undefined },
    })
    return res.data
  },

  /** The yard's payments to a supplier with money on account, oldest first. */
  advances: async (yardId: number, supplierId: number): Promise<PartyAdvance[]> => {
    const res = await axiosInstance.get<PartyAdvance[]>(`${YARDS}/advances`, { params: { yard_id: yardId, party_id: supplierId } })
    return res.data
  },
}
