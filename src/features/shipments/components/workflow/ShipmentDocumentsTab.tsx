import { useState } from 'react'
import { Download, Loader2, Trash2, Upload } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { EmptyState } from '@/components/shared/EmptyState'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { DocumentTypeSelect } from '@/features/document-types/components/DocumentTypeSelect'
import { getPaginatedItems } from '@/lib/normalizePagination'
import {
  useDeleteShipmentDocument,
  useReplaceShipmentDocument,
  useShipmentDocuments,
  useUpdateShipmentDocument,
  useUploadShipmentDocument,
} from '../../hooks/useClearanceWorkflow'
import { SHIPMENT_DOCUMENT_MAX_BYTES } from '../../utils/clearanceWorkflowLabels'

interface ShipmentDocumentsTabProps {
  shipmentId: number
  readOnly?: boolean
}

function formatBytes(size: number | null | undefined): string {
  if (size == null) return '—'
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

export function ShipmentDocumentsTab({ shipmentId, readOnly = false }: ShipmentDocumentsTabProps) {
  const [open, setOpen] = useState(false)
  const [documentTypeId, setDocumentTypeId] = useState<number | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [isClientVisible, setIsClientVisible] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const [replacingId, setReplacingId] = useState<number | null>(null)

  const { data, isLoading } = useShipmentDocuments(shipmentId)
  const { mutate: upload, isPending } = useUploadShipmentDocument(shipmentId)
  const { mutate: replaceDoc, isPending: replacing } = useReplaceShipmentDocument(shipmentId)
  const { mutate: updateDoc } = useUpdateShipmentDocument(shipmentId)
  const { mutate: removeDoc } = useDeleteShipmentDocument(shipmentId)
  const documents = getPaginatedItems(data)

  const handleUpload = () => {
    setLocalError(null)
    if (!documentTypeId || !file) {
      setLocalError('اختر نوع المستند والملف')
      return
    }
    if (file.size > SHIPMENT_DOCUMENT_MAX_BYTES) {
      setLocalError('حجم الملف يتجاوز 20 ميجابايت')
      return
    }
    upload(
      { document_type_id: documentTypeId, file, is_client_visible: isClientVisible },
      {
        onSuccess: () => {
          setOpen(false)
          setFile(null)
          setDocumentTypeId(null)
          setIsClientVisible(false)
        },
      }
    )
  }

  const handleReplace = (doc: (typeof documents)[number], file: File | undefined) => {
    if (!file) return
    if (file.size > SHIPMENT_DOCUMENT_MAX_BYTES) {
      setLocalError('حجم الملف يتجاوز 20 ميجابايت')
      return
    }
    setLocalError(null)
    setReplacingId(doc.id)
    replaceDoc(
      {
        documentId: doc.id,
        data: {
          document_type_id: doc.document_type_id,
          file,
          is_client_visible: doc.is_client_visible,
        },
      },
      { onSettled: () => setReplacingId(null) }
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-slate-800">مستندات الشحنة</h2>
          <p className="text-sm text-slate-500">اختيارية — لا يُشترط وجود مستند</p>
        </div>
        {!readOnly && (
        <Can permission="documents.store">
          <Button type="button" className="btn-primary" onClick={() => setOpen(true)}>
            <Upload className="w-4 h-4" />
            رفع
          </Button>
        </Can>
        )}
      </div>
      {localError && !open && <p className="text-sm text-red-500">{localError}</p>}

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full" dir="rtl">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">النوع</th>
                <th className="table-header-cell">الملف</th>
                <th className="table-header-cell">الحجم</th>
                <th className="table-header-cell">ظاهر للعميل</th>
                <th className="table-header-cell">التاريخ</th>
                <th className="table-header-cell w-28">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={3} cols={6} />
              ) : documents.length === 0 ? (
                <EmptyState title="لا مستندات" description="المستندات اختيارية لهذه الشحنة" />
              ) : (
                documents.map((doc) => (
                  <tr key={doc.id} className="table-row">
                    <td className="table-cell">
                      {doc.document_type?.name_ar ?? `#${doc.document_type_id}`}
                    </td>
                    <td className="table-cell">{doc.original_name ?? '—'}</td>
                    <td className="table-cell text-sm">{formatBytes(doc.file_size)}</td>
                    <td className="table-cell">
                      {!readOnly && <Can
                        permission="documents.update"
                        fallback={
                          <span>{doc.is_client_visible ? 'نعم' : 'لا'}</span>
                        }
                      >
                        <input
                          type="checkbox"
                          checked={doc.is_client_visible}
                          onChange={(e) =>
                            updateDoc({
                              documentId: doc.id,
                              data: { is_client_visible: e.target.checked },
                            })
                          }
                        />
                      </Can>}
                      {readOnly && <span>{doc.is_client_visible ? 'نعم' : 'لا'}</span>}
                    </td>
                    <td className="table-cell text-sm">
                      {doc.created_at
                        ? new Date(doc.created_at).toLocaleDateString('ar-SA')
                        : '—'}
                    </td>
                    <td className="table-cell">
                      <div className="flex gap-1">
                        <Can permission="documents.show">
                          {doc.file_url && (
                            <a
                              href={doc.file_url}
                              target="_blank"
                              rel="noreferrer"
                              className="btn btn-ghost btn-sm"
                            >
                              <Download className="w-4 h-4" />
                            </a>
                          )}
                        </Can>
                        {!readOnly && <Can permission="documents.store">
                          <label className="btn btn-ghost btn-sm cursor-pointer" title="استبدال الملف">
                            {replacing && replacingId === doc.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Upload className="w-4 h-4" />
                            )}
                            <input
                              type="file"
                              className="hidden"
                              disabled={replacing}
                              onChange={(e) => {
                                handleReplace(doc, e.target.files?.[0])
                                e.target.value = ''
                              }}
                            />
                          </label>
                        </Can>}
                        {!readOnly && <Can permission="documents.destroy">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeDoc(doc.id)}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </Can>}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {open && !readOnly && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="card p-6 w-full max-w-md space-y-4">
            <h3 className="font-semibold">رفع مستند</h3>
            <div>
              <Label>نوع المستند</Label>
              <DocumentTypeSelect value={documentTypeId} onChange={setDocumentTypeId} />
            </div>
            <div>
              <Label>الملف</Label>
              <input
                type="file"
                className="input w-full mt-1"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={isClientVisible}
                onChange={(e) => setIsClientVisible(e.target.checked)}
              />
              ظاهر للعميل
            </label>
            {localError && <p className="text-sm text-red-500">{localError}</p>}
            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                إلغاء
              </Button>
              <Button type="button" className="btn-primary" disabled={isPending} onClick={handleUpload}>
                {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'رفع'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
