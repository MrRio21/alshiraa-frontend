import { axiosInstance } from '@/lib/axios'
import type { YearCloseRow, YearClosePreview, YearClosing } from '../types/yearClose.type'

const BASE = '/accounting/year-close'

/** The yearly close: revenue and expenses into retained earnings, the year locked. */
export const yearCloseService = {
  years: async (): Promise<{ years: YearCloseRow[] }> => {
    const res = await axiosInstance.get<{ years: YearCloseRow[] }>(BASE)
    return res.data
  },

  preview: async (year: number): Promise<YearClosePreview> => {
    const res = await axiosInstance.get<YearClosePreview>(`${BASE}/${year}/preview`)
    return res.data
  },

  close: async (year: number): Promise<YearClosing> => {
    const res = await axiosInstance.post<YearClosing>(BASE, { year })
    return res.data
  },

  reopen: async (id: number, reason: string): Promise<YearClosing> => {
    const res = await axiosInstance.post<YearClosing>(`${BASE}/${id}/reopen`, { reason })
    return res.data
  },
}
