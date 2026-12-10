import { useState } from 'react'
import { Download, Trash2, Upload, Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { EmptyState } from '@/components/shared/EmptyState'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { getPaginatedItems } from '@/lib/normalizePagination'
import {
  CONTRACT_DOCUMENT_EXTENSIONS,
  CONTRACT_DOCUMENT_MAX_BYTES,
  isAllowedContractDocument,
} from '../api/contractDocumentService'
import {
  useContractDocuments,
  useUploadContractDocument,
  useUpdateContractDocumentStatus,
  useDeleteContractDocument,
  useDownloadContractDocument,
} from '../hooks/useContractDocuments'
import type { ContractDocumentOwner, ContractDocumentStatus } from '../types/contract.type'
import {
  DOCUMENT_STATUSES,
  DOCUMENT_STATUS_LABELS,
} from '../utils/contractLabels'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

interface ContractDocumentsSectionProps {
  contractId: number
  /** Client contract (default) or carrier contract. */
  owner?: ContractDocumentOwner
}

const ACCEPT = CONTRACT_DOCUMENT_EXTENSIONS.map((extension) => `.${extension}`).join(',')

function formatBytes(size: number | null | undefined): string {
  if (size == null) return '—'
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

export function ContractDocumentsSection({ contractId, owner = 'contract' }: ContractDocumentsSectionProps) {
  const permission = owner === 'carrier-contract' ? 'carrier-contract-documents' : 'contract-documents'
  const [open, setOpen] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [documentStatus, setDocumentStatus] =
    useState<ContractDocumentStatus>('generated')
  const [localError, setLocalError] = useState<string | null>(null)

  const { data, isLoading, error } = useContractDocuments(contractId, { per_page: 50 }, owner)
  const { mutate: upload, isPending } = useUploadContractDocument(contractId, owner)
  const { mutate: updateStatus } = useUpdateContractDocumentStatus(contractId, owner)
  const { mutate: removeDoc } = useDeleteContractDocument(contractId, owner)
  const { mutate: download, isPending: isDownloading, variables: downloading } = useDownloadContractDocument()
  const documents = getPaginatedItems(data)


  const handleUpload = () => {
    setLocalError(null)
    if (!file) {
      setLocalError(t('اختر ملفاً للرفع'))
      return
    }
    if (!isAllowedContractDocument(file.name)) {
      setLocalError(t('نوع الملف غير مسموح — PDF أو صورة أو Word أو Excel'))
      return
    }
    if (file.size > CONTRACT_DOCUMENT_MAX_BYTES) {
      setLocalError(t('حجم الملف يتجاوز الحد الأقصى 20 ميجابايت'))
      return
    }
    upload(
      { file, document_status: documentStatus },
      {
        onSuccess: () => {
          setOpen(false)
          setFile(null)
          setDocumentStatus('generated')
        },
      }
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-slate-800">{t('مستندات العقد')}</h2>
          <p className="text-sm text-slate-500">
            
            {t('رفع ومشاهدة مستندات العقد (حد أقصى 20 ميجابايت)')}
          </p>
        </div>
        <Can permission={`${permission}.store`}>
          <Button type="button" className="btn-primary" onClick={() => setOpen(true)}>
            <Upload className="w-4 h-4" />
            
            {t('رفع مستند')}
          </Button>
        </Can>
      </div>

      {error && <p className="text-sm text-red-500">{t('تعذر تحميل المستندات')}</p>}

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('الاسم')}</th>
                <th className="table-header-cell">{t('الحجم')}</th>
                <th className="table-header-cell">{t('الحالة')}</th>
                <th className="table-header-cell">{t('تاريخ الرفع')}</th>
                <th className="table-header-cell w-36">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={3} cols={5} />
              ) : documents.length === 0 ? (
                <EmptyState title={t('لا توجد مستندات')} description={t('ارفع مستنداً للعقد')} />
              ) : (
                documents.map((doc) => (
                  <tr key={doc.id} className="table-row">
                    <td className="table-cell">{doc.original_name}</td>
                    <td className="table-cell text-sm">{formatBytes(doc.file_size)}</td>
                    <td className="table-cell">
                      <Can
                        permission={`${permission}.update`}
                        fallback={
                          <span className="badge badge-secondary">
                            {t(DOCUMENT_STATUS_LABELS[doc.document_status]) ??
                              doc.document_status}
                          </span>
                        }
                      >
                        <select
                          className="input input-sm"
                          value={doc.document_status}
                          onChange={(e) =>
                            updateStatus({
                              documentId: doc.id,
                              data: {
                                document_status: e.target.value as ContractDocumentStatus,
                              },
                            })
                          }
                        >
                          {DOCUMENT_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {t(DOCUMENT_STATUS_LABELS[s])}
                            </option>
                          ))}
                        </select>
                      </Can>
                    </td>
                    <td className="table-cell text-sm">
                      {doc.created_at
                        ? new Date(doc.created_at).toLocaleDateString(getDateLocale())
                        : '—'}
                    </td>
                    <td className="table-cell">
                      <div className="flex gap-1">
                        <Can permission={`${permission}.show`}>
                          <button
                            type="button"
                            className="btn-ghost btn-sm"
                            title={t('تحميل / عرض')}
                            disabled={isDownloading && downloading?.id === doc.id}
                            onClick={() => download(doc)}
                          >
                            {isDownloading && downloading?.id === doc.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Download className="w-4 h-4" />
                            )}
                          </button>
                        </Can>
                        <Can permission={`${permission}.destroy`}>
                          <button
                            type="button"
                            className="btn-ghost btn-sm text-red-600"
                            onClick={() => {
                              if (confirm(`حذف المستند "${doc.original_name}"؟`)) {
                                removeDoc(doc.id)
                              }
                            }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </Can>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="card w-full max-w-md space-y-4 p-6 bg-white">
            <h3 className="font-semibold text-slate-800">{t('رفع مستند عقد')}</h3>
            <p className="text-xs text-slate-500">
              {t('PDF أو صورة أو Word أو Excel — حد أقصى 20 ميجابايت')}
            </p>

            <div className="space-y-2">
              <Label>{t('الملف')}</Label>
              <input
                type="file"
                accept={ACCEPT}
                className="input w-full"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </div>

            <div className="space-y-2">
              <Label>{t('حالة المستند')}</Label>
              <select
                className="input w-full"
                value={documentStatus}
                onChange={(e) =>
                  setDocumentStatus(e.target.value as ContractDocumentStatus)
                }
              >
                {DOCUMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t(DOCUMENT_STATUS_LABELS[s])}
                  </option>
                ))}
              </select>
            </div>

            {localError && <p className="text-sm text-red-500">{localError}</p>}

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                
                {t('إلغاء')}
              </Button>
              <Button type="button" onClick={handleUpload} disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
                
                {t('رفع')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
