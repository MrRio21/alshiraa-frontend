import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { toast } from 'sonner'
import { financeSettingKeys, financialReportKeys, fiscalYearKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { financeSettingService } from '../api/financeSettingService'
import { fiscalYearService } from '../api/fiscalYearService'
import { FINANCE_PERMISSIONS } from '../constants/finance.constants'
import type { CloseFiscalYearPayload } from '../types/fiscalYear.type'
import { t } from '@/i18n/t'

export function useFinanceSettings(enabled = true) {
  const can = useAuthStore((state) => state.hasPermission(FINANCE_PERMISSIONS.settingsIndex))
  return useQuery({
    queryKey: financeSettingKeys.list(),
    queryFn: () => financeSettingService.list(),
    enabled: enabled && can,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}

export function useUpdateFinanceSetting() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ key, value }: { key: string; value: string | number }) =>
      financeSettingService.update(key, value),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: financeSettingKeys.all })
      toast.success(t('تم حفظ الإعداد'))
    },
    onError: (error: unknown) => {
      const fields = getValidationErrors(error)
      const firstField = fields ? Object.values(fields).flat()[0] : undefined
      toast.error(firstField || getErrorMessage(error, t('تعذر حفظ الإعداد')))
    },
  })
}

export function useUploadCompanyLogo() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (file: File) => financeSettingService.uploadLogo(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: financeSettingKeys.all })
      toast.success(t('تم رفع الشعار'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('تعذر رفع الشعار')))
    },
  })
}

export function useFiscalYearPreview(year: number | undefined, enabled = true) {
  const can = useAuthStore((state) => state.hasPermission(FINANCE_PERMISSIONS.fiscalPreview))
  return useQuery({
    queryKey: fiscalYearKeys.preview(year ?? 0),
    queryFn: () => fiscalYearService.preview(year!),
    enabled: enabled && can && year != null && year > 2000,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}

export function useCloseFiscalYear() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ year, payload }: { year: number; payload: CloseFiscalYearPayload }) =>
      fiscalYearService.close(year, payload),
    onSuccess: (_data, { year }) => {
      queryClient.invalidateQueries({ queryKey: fiscalYearKeys.all })
      queryClient.invalidateQueries({ queryKey: financeSettingKeys.all })
      queryClient.invalidateQueries({ queryKey: financialReportKeys.all })
      toast.success(`تم إقفال السنة المالية ${year}`)
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('تعذر إقفال السنة المالية')))
    },
  })
}
