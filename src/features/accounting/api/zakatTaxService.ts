import { axiosInstance } from '@/lib/axios'
import type { ZakatTaxAssessment, ZakatTaxInput, ZakatYearRow } from '../types/zakatTax.type'

const BASE = '/accounting/zakat-tax'

/** The yearly zakat and income tax: amounts entered by the accountant, with notes. */
export const zakatTaxService = {
  years: async (): Promise<{ years: ZakatYearRow[] }> => {
    const res = await axiosInstance.get<{ years: ZakatYearRow[] }>(BASE)
    return res.data
  },

  post: async (input: ZakatTaxInput): Promise<ZakatTaxAssessment> => {
    const res = await axiosInstance.post<ZakatTaxAssessment>(BASE, input)
    return res.data
  },

  cancel: async (id: number, reason: string): Promise<ZakatTaxAssessment> => {
    const res = await axiosInstance.post<ZakatTaxAssessment>(`${BASE}/${id}/cancel`, { reason })
    return res.data
  },

  /** What posted years still owe (the zakat / income tax payment vouchers). */
  due: async (): Promise<{ zakat: string; income_tax: string }> => {
    const res = await axiosInstance.get<{ zakat: string; income_tax: string }>(`${BASE}/due`)
    return res.data
  },
}
