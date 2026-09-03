import { axiosInstance } from '@/lib/axios'
import type { FinanceSetting } from '../types/financeSetting.type'

function unwrapSettings(raw: unknown): FinanceSetting[] {
  if (Array.isArray(raw)) return raw as FinanceSetting[]
  if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)) {
    return (raw as { data: FinanceSetting[] }).data
  }
  return []
}

export const financeSettingService = {
  list: async (): Promise<FinanceSetting[]> => {
    const res = await axiosInstance.get<unknown>('/finance-settings', {
      skipGlobalErrorHandler: true,
    })
    return unwrapSettings(res.data)
  },

  update: async (key: string, value: string | number): Promise<FinanceSetting> => {
    const res = await axiosInstance.put<FinanceSetting>(
      `/finance-settings/${key}`,
      { value },
      { skipGlobalErrorHandler: true }
    )
    return res.data
  },

  uploadLogo: async (file: File): Promise<FinanceSetting> => {
    const body = new FormData()
    body.append('logo', file)
    const res = await axiosInstance.post<FinanceSetting>(
      '/finance-settings/company-logo',
      body,
      { skipGlobalErrorHandler: true }
    )
    return res.data
  },
}
