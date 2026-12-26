import { formatDate } from '@/lib/formatDate'
import { toast } from 'sonner'
import { Eye, FileText, Loader2, Trash2 } from 'lucide-react'
import { downloadAuthorizedFile, openBlobInNewTab } from '@/lib/authorizedDownload'
import { Button } from '@/components/ui/button'
import { employeeDocumentService } from '../api/hrServices'
import { useDeleteEmployeeDocument, useEmployeeDocuments } from '../hooks/useEmployeeRecord'
import type { EmployeeDocument } from '../types/hr.types'
import { t } from '@/i18n/t'

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/** The named files already on the employee's record: open or delete each one (employees.documents). */
export function EmployeeDocumentList({ employeeId }: { employeeId: number }) {
  const { data: documents, isLoading } = useEmployeeDocuments(employeeId)
  const remove = useDeleteEmployeeDocument(employeeId)

  const open = async (document: EmployeeDocument) => {
    try {
      openBlobInNewTab(await downloadAuthorizedFile(employeeDocumentService.filePath(employeeId, document.id)))
    } catch {
      toast.error(t('تعذر فتح المستند'))
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center p-4">
        <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
      </div>
    )
  }

  if (!documents?.length) {
    return <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-sm text-slate-400">{t('لا توجد مستندات')}</p>
  }

  return (
    <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
      {documents.map((document) => (
        <div key={document.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <FileText className="h-5 w-5 shrink-0 text-navy-700" />
            <div className="min-w-0">
              <div className="truncate font-medium text-slate-800">{document.name}</div>
              <div className="text-[11.5px] text-slate-400">
                <span dir="ltr">{formatDate(document.created_at)}</span>
                {document.uploaded_by ? ` · ${document.uploaded_by}` : ''} · {formatSize(document.size)}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button type="button" variant="ghost" size="sm" onClick={() => open(document)} title={t('عرض')} aria-label={`${t('عرض')} ${document.name}`}>
              <Eye className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-red-600 hover:bg-red-50"
              disabled={remove.isPending}
              title={t('حذف')}
              aria-label={`${t('حذف')} ${document.name}`}
              onClick={() => {
                if (confirm(`${t('هل أنت متأكد من حذف')} "${document.name}"؟`)) remove.mutate(document.id)
              }}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  )
}
