import { axiosInstance } from '@/lib/axios'
import type { AppSetting, SettingGroup, SettingValues } from '../types/settings.type'

export const settingsService = {
  getGroup: async (group: SettingGroup): Promise<AppSetting[]> => {
    const res = await axiosInstance.get<AppSetting[]>(`/management/settings/${group}`)
    return res.data
  },

  /** A `file` setting's image (logo, letterhead), fetched with the user's token. */
  fileBlob: async (group: SettingGroup, key: string): Promise<Blob> => {
    const res = await axiosInstance.get<Blob>(`/management/settings/${group}/files/${key}`, {
      responseType: 'blob',
      params: { _: Date.now() },
      skipGlobalErrorHandler: true,
    })
    return res.data
  },

  uploadFile: async (group: SettingGroup, key: string, file: File): Promise<AppSetting[]> => {
    const form = new FormData()
    form.append('file', file)
    const res = await axiosInstance.post<AppSetting[]>(`/management/settings/${group}/files/${key}`, form, { timeout: 60_000 })
    return res.data
  },

  removeFile: async (group: SettingGroup, key: string): Promise<AppSetting[]> => {
    const res = await axiosInstance.delete<AppSetting[]>(`/management/settings/${group}/files/${key}`)
    return res.data
  },

  updateGroup: async (group: SettingGroup, values: SettingValues): Promise<AppSetting[]> => {
    const res = await axiosInstance.put<AppSetting[]>(`/management/settings/${group}`, { settings: values })
    return res.data
  },
}
