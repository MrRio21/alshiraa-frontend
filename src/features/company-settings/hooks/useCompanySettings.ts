import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { companySettingsService } from '../api/companySettingsService'
import { companySettingsKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { CompanySettings, UpdateCompanySettingsInput } from '../types/companySettings.type'
import { t } from '@/i18n/t'

export function useCompanySettings(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: companySettingsKeys.company(),
    queryFn: () => companySettingsService.get(),
    enabled: options?.enabled ?? true,
  })
}

export function useCompanyLogoPreview(settings: CompanySettings | undefined) {
  const hasLogo = Boolean(settings?.has_logo)
  const logoUrl = settings?.logo_url ?? null
  const enabled = hasLogo && Boolean(logoUrl)

  const query = useQuery({
    queryKey: companySettingsKeys.logo(),
    queryFn: async ({ signal }) => {
      if (!logoUrl) {
        throw new Error(t('تعذر تحميل شعار الشركة'))
      }
      const blob = await companySettingsService.getLogoBlob(logoUrl, signal)
      return URL.createObjectURL(blob)
    },
    enabled,
    staleTime: 0,
    gcTime: 0,
    structuralSharing: false,
  })

  useEffect(() => {
    const url = query.data
    if (!url) return
    return () => {
      URL.revokeObjectURL(url)
    }
  }, [query.data])

  return {
    previewUrl: enabled ? (query.data ?? null) : null,
    isLoading: Boolean(enabled && !query.isError && !query.data),
    isError: Boolean(enabled && query.isError),
  }
}

export function useUpdateCompanySettings() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: UpdateCompanySettingsInput) => companySettingsService.update(data),
    onSuccess: async (settings) => {
      queryClient.setQueryData(companySettingsKeys.company(), settings)
      queryClient.removeQueries({ queryKey: companySettingsKeys.logo() })
      await queryClient.invalidateQueries({ queryKey: companySettingsKeys.all })
      toast.success(t('تم حفظ بيانات الشركة بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل حفظ بيانات الشركة')))
    },
  })
}
