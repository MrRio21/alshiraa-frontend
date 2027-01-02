import { useMutation, useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { t } from '@/i18n/t'
import { authorizedDownloadError, openBlobInNewTab, saveBlobAsFile } from '@/lib/authorizedDownload'
import { yardEntryKeys } from '@/lib/query-keys'
import { yardReportsService } from '../api/yardReportsService'
import { YARD_REPORT_LABELS } from '../constants'
import type { YardReportKey, YardReportParams } from '../types/yardReport.type'

/** Under the entries' lists key: a saved entry or exit refreshes the reports too. */
export function useYardReport(report: YardReportKey, params: YardReportParams, enabled: boolean) {
  return useQuery({
    queryKey: [...yardEntryKeys.lists(), 'reports', report, params],
    queryFn: () => yardReportsService.run(report, params),
    enabled,
    // The last result stays while a filter changes, but never under another report's tab.
    placeholderData: (previous) => (previous?.report === report ? previous : undefined),
  })
}

export function useYardReportFile(report: YardReportKey, params: YardReportParams) {
  return useMutation({
    mutationFn: (format: 'pdf' | 'excel') => yardReportsService.file(report, format, params),
    onSuccess: (blob, format) => {
      if (format === 'pdf') openBlobInNewTab(blob)
      else saveBlobAsFile(blob, `${t(YARD_REPORT_LABELS[report])}.xlsx`)
    },
    onError: (error) => toast.error(authorizedDownloadError(error, t('تعذر تحميل الملف'))),
  })
}
