import { useEffect, useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { managementKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { settingsService } from '../api/settingsService'
import { SETTINGS_SHOW } from '../constants/permissions'
import type { SettingGroup, SettingValues } from '../types/settings.type'
import { t } from '@/i18n/t'

export function useSettings(group: SettingGroup) {
  const canView = useAuthStore((state) => state.hasPermission(SETTINGS_SHOW))

  return useQuery({
    queryKey: managementKeys.settings(group),
    queryFn: () => settingsService.getGroup(group),
    enabled: canView,
  })
}

export function useUpdateSettings(group: SettingGroup) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: SettingValues) => settingsService.updateGroup(group, values),
    onSuccess: (settings) => {
      queryClient.setQueryData(managementKeys.settings(group), settings)
      toast.success(t('تم حفظ الإعدادات'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('تعذر حفظ الإعدادات')))
    },
  })
}

/** Object URL of a `file` setting's image while it exists; revoked on change. */
export function useSettingFilePreview(group: SettingGroup, key: string, exists: boolean, version: number) {
  const { data: blob, isLoading } = useQuery({
    queryKey: [...managementKeys.settings(group), 'file', key, version],
    queryFn: () => settingsService.fileBlob(group, key),
    enabled: exists,
    staleTime: Infinity,
  })
  const url = useMemo(() => (exists && blob ? URL.createObjectURL(blob) : null), [blob, exists])

  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url)
  }, [url])

  return { url, isLoading: exists && isLoading }
}

/** Upload (file) or remove (null) a `file` setting's image. */
export function useSettingFile(group: SettingGroup, key: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File | null) => (file ? settingsService.uploadFile(group, key, file) : settingsService.removeFile(group, key)),
    onSuccess: (settings) => {
      queryClient.setQueryData(managementKeys.settings(group), settings)
      toast.success(t('تم حفظ الإعدادات'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      toast.error(fieldErrors ? Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة') : getErrorMessage(error, t('تعذر حفظ الإعدادات')))
    },
  })
}
