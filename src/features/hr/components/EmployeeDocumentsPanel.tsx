import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { Eye, FileText, Loader2, Paperclip, Trash2, Upload } from 'lucide-react'
import { getValidationErrors } from '@/lib/axios'
import { downloadAuthorizedFile, openBlobInNewTab } from '@/lib/authorizedDownload'
import { useAuthStore } from '@/store/authStore'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { FormSectionCard } from '@/features/transport/components/shared/FormSectionCard'
import { employeeDocumentService } from '../api/hrServices'
import { useDeleteEmployeeDocument, useEmployeeDocuments, useUploadEmployeeDocument } from '../hooks/useEmployeeRecord'
import type { EmployeeDocument } from '../types/hr.types'
import { t } from '@/i18n/t'

const ACCEPT = '.pdf,.png,.jpg,.jpeg,.webp'

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/** Named files on the employee's record (HR and the administration: employees.documents). */
export function EmployeeDocumentsPanel({ employeeId }: { employeeId: number }) {
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const allowed = hasPermission('employees.documents')
  const { data: documents, isLoading } = useEmployeeDocuments(employeeId, allowed)
  const upload = useUploadEmployeeDocument(employeeId)
  const remove = useDeleteEmployeeDocument(employeeId)
  const fileInput = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})

  if (!allowed) return null

  const submit = () => {
    const next: Record<string, string> = {}
    if (!name.trim()) next.name = t('اكتب اسم المستند')
    if (!file) next.file = t('اختر الملف')
    setErrors(next)
    if (!file || Object.keys(next).length > 0) return
    upload.mutate(
      { name: name.trim(), file },
      {
        onSuccess: () => {
          setName('')
          setFile(null)
          if (fileInput.current) fileInput.current.value = ''
        },
        onError: (error) => {
          const v = getValidationErrors(error)
          if (v) setErrors(Object.fromEntries(Object.entries(v).map(([k, m]) => [k, m[0] ?? ''])))
        },
      }
    )
  }

  const open = async (document: EmployeeDocument) => {
    try {
      openBlobInNewTab(await downloadAuthorizedFile(employeeDocumentService.filePath(employeeId, document.id)))
    } catch {
      toast.error(t('تعذر فتح المستند'))
    }
  }

  return (
    <FormSectionCard icon={<Paperclip className="h-5 w-5" />} title={t('مستندات الموظف')}>
      <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-start">
        <div className="space-y-1.5">
          <Label htmlFor="document_name">{t('اسم المستند')}</Label>
          <Input
            id="document_name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('مثال: صورة الإقامة')}
            maxLength={150}
          />
          {errors.name && <p className="text-xs text-red-600">{errors.name}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="document_file">{t('الملف')}</Label>
          <input
            id="document_file"
            ref={fileInput}
            type="file"
            accept={ACCEPT}
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="block w-full text-sm text-slate-600 file:me-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200"
          />
          <p className="text-[11.5px] text-slate-400">{t('PDF أو صورة، حتى 10 ميجا')}</p>
          {errors.file && <p className="text-xs text-red-600">{errors.file}</p>}
        </div>
        <Button type="button" className="md:mt-6" disabled={upload.isPending} onClick={submit}>
          {upload.isPending ? <Loader2 className="h-4 w-4 animate-spin ms-2" /> : <Upload className="h-4 w-4 ms-2" />}
          {t('رفع')}
        </Button>
      </div>

      <div className="mt-5 divide-y divide-slate-100 rounded-lg border border-slate-200">
        {isLoading ? (
          <div className="flex justify-center p-6">
            <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          </div>
        ) : !documents?.length ? (
          <p className="p-6 text-center text-sm text-slate-400">{t('لا توجد مستندات')}</p>
        ) : (
          documents.map((document) => (
            <div key={document.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <FileText className="h-5 w-5 shrink-0 text-navy-700" />
                <div className="min-w-0">
                  <div className="truncate font-medium text-slate-800">{document.name}</div>
                  <div className="text-[11.5px] text-slate-400">
                    <span dir="ltr">{document.created_at.slice(0, 10)}</span>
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
          ))
        )}
      </div>
    </FormSectionCard>
  )
}
