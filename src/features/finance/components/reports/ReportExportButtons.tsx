import { useState } from 'react'
import { Download, FileSpreadsheet, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  financialReportService,
  type FinancialReportExportFormat,
  type FinancialReportExportKind,
} from '../../api/financialReportService'
import {
  authorizedDownloadError,
  saveBlobAsFile,
} from '../../utils/authorizedDownload'
import { t } from '@/i18n/t'

export interface ReportExportParams {
  report: FinancialReportExportKind
  account_id?: number
  client_id?: number
  from_date?: string
  to_date?: string
  as_of_date?: string
  source?: string
  transport_kind?: string | null
  disabled?: boolean
}

export function ReportExportButtons({
  report,
  account_id,
  client_id,
  from_date,
  to_date,
  as_of_date,
  source,
  transport_kind,
  disabled = false,
}: ReportExportParams) {
  const [pending, setPending] = useState<FinancialReportExportFormat | null>(null)

  const exportReport = async (format: FinancialReportExportFormat) => {
    if (disabled || pending) return
    if (report === 'account-statement' && (account_id == null || account_id <= 0)) {
      toast.error(t('اختر حساباً أولاً'))
      return
    }
    if (report === 'client-statement' && (client_id == null || client_id <= 0)) {
      toast.error(t('اختر عميلاً أولاً'))
      return
    }

    setPending(format)
    try {
      const blob = await financialReportService.export({
        report,
        format,
        account_id,
        client_id,
        from_date,
        to_date,
        as_of_date,
        source,
        transport_kind,
      })
      const ext = format === 'pdf' ? 'pdf' : 'xlsx'
      saveBlobAsFile(blob, `report-${report}.${ext}`)
      toast.success(t('تم تصدير التقرير'))
    } catch (error) {
      toast.error(authorizedDownloadError(error, t('تعذر تصدير التقرير')))
    } finally {
      setPending(null)
    }
  }

  return (
    <div className="ms-auto flex flex-wrap items-center gap-2">
      <button
        type="button"
        className="btn-secondary btn-sm inline-flex items-center gap-1.5"
        disabled={disabled || pending != null}
        onClick={() => void exportReport('pdf')}
      >
        {pending === 'pdf' ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Download className="h-3.5 w-3.5" />
        )}
        {t('تصدير PDF')}
      </button>
      <button
        type="button"
        className="btn-secondary btn-sm inline-flex items-center gap-1.5"
        disabled={disabled || pending != null}
        onClick={() => void exportReport('xlsx')}
      >
        {pending === 'xlsx' ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <FileSpreadsheet className="h-3.5 w-3.5" />
        )}
        {t('تصدير Excel')}
      </button>
    </div>
  )
}
