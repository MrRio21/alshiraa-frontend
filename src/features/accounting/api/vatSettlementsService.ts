import { axiosInstance } from '@/lib/axios'
import type { VatPeriodsResult, VatPeriodRow, VatReturn } from '../types/vatSettlement.type'

const BASE = '/accounting/vat-settlements'

/** The VAT return page: periods, one period's return and PDF, settling and reopening. */
export const vatSettlementsService = {
  periods: async (): Promise<VatPeriodsResult> => {
    const res = await axiosInstance.get<VatPeriodsResult>(BASE)
    return res.data
  },

  period: async (start: string, end: string): Promise<VatReturn> => {
    const res = await axiosInstance.get<VatReturn>(`${BASE}/period`, { params: { start, end } })
    return res.data
  },

  settle: async (start: string): Promise<VatPeriodRow> => {
    const res = await axiosInstance.post<VatPeriodRow>(BASE, { start })
    return res.data
  },

  cancel: async (id: number, reason: string): Promise<VatPeriodRow> => {
    const res = await axiosInstance.post<VatPeriodRow>(`${BASE}/${id}/cancel`, { reason })
    return res.data
  },

  /** What settled periods still owe (the VAT payment voucher). */
  due: async (): Promise<{ due: string }> => {
    const res = await axiosInstance.get<{ due: string }>(`${BASE}/due`)
    return res.data
  },

  pdfPath: `${BASE}/period/pdf`,
}
