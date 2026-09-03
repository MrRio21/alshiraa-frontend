import { axiosInstance } from '@/lib/axios'
import type { CloseFiscalYearPayload, FiscalYearPreview } from '../types/fiscalYear.type'

export const fiscalYearService = {
  preview: async (year: number): Promise<FiscalYearPreview> => {
    const res = await axiosInstance.get<FiscalYearPreview>(`/fiscal-years/${year}/preview`, {
      skipGlobalErrorHandler: true,
    })
    return res.data
  },

  close: async (year: number, payload: CloseFiscalYearPayload): Promise<unknown> => {
    const res = await axiosInstance.post(`/fiscal-years/${year}/close`, payload, {
      skipGlobalErrorHandler: true,
    })
    return res.data
  },
}
