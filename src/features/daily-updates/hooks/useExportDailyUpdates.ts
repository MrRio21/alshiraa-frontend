import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { dailyUpdateService } from '../api/dailyUpdateService'
import { getErrorMessage } from '@/lib/axios'
import type { DailyUpdateListParams } from '../types/dailyUpdate.type'
import { t } from '@/i18n/t'

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

export function useExportDailyUpdates() {
  return useMutation({
    mutationFn: (params?: DailyUpdateListParams) => dailyUpdateService.export(params),
    onSuccess: (blob) => {
      const date = new Date().toISOString().slice(0, 10)
      downloadBlob(blob, `daily-updates-${date}.csv`)
      toast.success(t('تم تنزيل ملف التصدير'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل تصدير التحديثات اليومية')))
    },
  })
}
