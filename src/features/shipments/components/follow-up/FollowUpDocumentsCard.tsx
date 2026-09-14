import { useState } from 'react'
import { Loader2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { DocumentTypeSelect } from '@/features/document-types/components/DocumentTypeSelect'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { getValidationErrors } from '@/lib/axios'
import { useShipmentDocuments } from '../../hooks/useClearanceWorkflow'
import { followUpMutationError, useFollowUpUploadDocument } from '../../hooks/useFollowUpMutations'
import { OpenShipmentDocumentButton } from '../shared/OpenShipmentDocumentButton'
import { SHIPMENT_DOCUMENT_MAX_BYTES } from '../../utils/clearanceWorkflowLabels'
import { formatShipmentDate } from '../../utils/shipmentTableConstants'
import { t } from '@/i18n/t'

interface FollowUpDocumentsCardProps {
  shipmentId: number
  canWrite: boolean
}

export function FollowUpDocumentsCard({ shipmentId, canWrite }: FollowUpDocumentsCardProps) {
  const { data, isLoading } = useShipmentDocuments(shipmentId)
  const { mutate: upload, isPending } = useFollowUpUploadDocument(shipmentId)
  const documents = getPaginatedItems(data)
  const [documentTypeId, setDocumentTypeId] = useState<number | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [isClientVisible, setIsClientVisible] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = () => {
    setError(null)
    if (!documentTypeId || !file) {
      setError(t('اختر نوع المستند والملف'))
      return
    }
    if (file.size > SHIPMENT_DOCUMENT_MAX_BYTES) {
      setError(t('حجم الملف يتجاوز 20 ميجابايت'))
      return
    }
    upload(
      { document_type_id: documentTypeId, file, is_client_visible: isClientVisible },
      {
        onSuccess: () => {
          setDocumentTypeId(null)
          setFile(null)
          setIsClientVisible(false)
        },
        onError: (err) => {
          const fields = getValidationErrors(err)
          setError(fields ? Object.values(fields).flat()[0] ?? followUpMutationError(err, t('فشل الرفع')) : followUpMutationError(err, t('فشل الرفع')))
        },
      }
    )
  }

  return (
    <section className="card space-y-3 p-4">
      <div>
        <h2 className="font-semibold text-slate-800">{t('المستندات')}</h2>
        <p className="text-xs text-slate-500">{t('رفع المستندات التشغيلية عند الحاجة.')}</p>
      </div>
      <Can permission="documents.index" fallback={<p className="text-sm text-slate-500">{t('لا تملك صلاحية عرض المستندات.')}</p>}>
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
        ) : documents.length === 0 ? (
          <p className="text-sm text-slate-500">{t('لا توجد مستندات')}</p>
        ) : (
          <ul className="space-y-2">
            {documents.map((doc) => (
              <li key={doc.id} className="flex min-w-0 items-start justify-between gap-3 rounded-md border border-slate-200 p-2 text-sm">
                <div className="min-w-0">
                  <p className="break-words font-medium text-slate-800">{doc.original_name ?? '—'}</p>
                  <p className="text-xs text-slate-500">
                    {doc.document_type?.name_ar ?? `#${doc.document_type_id}`}  {t('· ظاهر للعميل:')}{' '}
                    {doc.is_client_visible ? t('نعم') : t('لا')} · {formatShipmentDate(doc.created_at)}
                  </p>
                </div>
                <Can permission="documents.show">
                  <OpenShipmentDocumentButton
                    shipmentId={shipmentId}
                    documentId={doc.id}
                    filename={doc.original_name}
                    mode="download"
                  />
                </Can>
              </li>
            ))}
          </ul>
        )}
      </Can>
      {canWrite && (
        <Can permission="documents.store">
          <div className="grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 md:grid-cols-3">
            <DocumentTypeSelect value={documentTypeId} onChange={setDocumentTypeId} allowEmpty />
            <input type="file" className="input w-full max-w-full min-w-0" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={isClientVisible} onChange={(e) => setIsClientVisible(e.target.checked)} />
              
              {t('ظاهر للعميل')}
            </label>
            {error && <p className="text-sm text-red-600 md:col-span-3">{error}</p>}
            <Button type="button" className="btn-primary w-full sm:w-auto" disabled={isPending} onClick={submit}>
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              
              {t('رفع / تحديث')}
            </Button>
          </div>
        </Can>
      )}
    </section>
  )
}
