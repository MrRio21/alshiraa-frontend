import { axiosInstance } from '@/lib/axios'
import type { AppSetting, SettingGroup, SettingValues } from '../types/settings.type'

export const settingsService = {
  getGroup: async (group: SettingGroup): Promise<AppSetting[]> => {
    const res = await axiosInstance.get<AppSetting[]>(`/management/settings/${group}`)
    return res.data
  },

  updateGroup: async (group: SettingGroup, values: SettingValues): Promise<AppSetting[]> => {
    const res = await axiosInstance.put<AppSetting[]>(`/management/settings/${group}`, { settings: values })
    return res.data
  },
}
