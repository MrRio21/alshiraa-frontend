import { useState } from 'react'
import { Download, Loader2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { Label } from '@/components/ui/label'
import { DocumentTypeSelect } from '@/features/document-types/components/DocumentTypeSelect'
import { useDocumentTypes } from '@/features/document-types/hooks/useDocumentTypes'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { getValidationErrors } from '@/lib/axios'
import { shipmentKeys } from '@/lib/query-keys'
import { useQueryClient } from '@tanstack/react-query'
import {
  useReplaceShipmentDocument,
  useShipmentDocuments,
  useUploadShipmentDocument,
} from '../../hooks/useClearanceWorkflow'
import { SHIPMENT_DOCUMENT_MAX_BYTES } from '../../utils/clearanceWorkflowLabels'
import {
  ENTRY_DOCUMENT_SLOTS,
  findEntryDocument,
  findEntryDocumentType,
  type EntryDocumentKind,
} from '../../utils/entryDocuments'
import { formatShipmentDate } from '../../utils/shipmentTableConstants'
import type { ShipmentDocument } from '../../types/clearanceWorkflow.type'
import { t } from '@/i18n/t'

interface EntryDocumentsCardProps {
  shipmentId: number
  canWrite: boolean
}

function formatBytes(size: number | null | undefined): string {
  if (size == null) return '—'
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

function firstValidationError(error: unknown, fallback: string): string {
  const fields = getValidationErrors(error)
  if (!fields) return fallback
  return Object.values(fields).flat()[0] ?? fallback
}

function ExistingFile({ doc }: { doc: ShipmentDocument }) {
  return (
    <div className="flex min-w-0 items-start justify-between gap-3 rounded-md border border-slate-200 p-2 text-sm">
      <div className="min-w-0">
        <p className="truncate font-medium text-slate-800">{doc.original_name ?? '—'}</p>
        <p className="text-xs text-slate-500">
          {formatBytes(doc.file_size)} · {formatShipmentDate(doc.created_at)}
        </p>
      </div>
      <Can permission="documents.show">
        {doc.file_url ? (
          <a
            href={doc.file_url}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 text-navy-700 hover:underline"
            title={t('تنزيل')}
          >
            <Download className="h-4 w-4" />
          </a>
        ) : null}
      </Can>
    </div>
  )
}

function EntryDocumentSlot({
  shipmentId,
  kind,
  title,
  description,
  canWrite,
  document,
  documentTypeId,
  typeMissing,
}: {
  shipmentId: number
  kind: EntryDocumentKind
  title: string
  description: string
  canWrite: boolean
  document?: ShipmentDocument
  documentTypeId: number | null
  typeMissing: boolean
}) {
  const queryClient = useQueryClient()
  const { mutate: upload, isPending: uploading } = useUploadShipmentDocument(shipmentId)
  const { mutate: replaceDoc, isPending: replacing } = useReplaceShipmentDocument(shipmentId)
  const [file, setFile] = useState<File | null>(null)
  const [fallbackTypeId, setFallbackTypeId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [inputKey, setInputKey] = useState(0)
  const resolvedTypeId = documentTypeId ?? fallbackTypeId
  const busy = uploading || replacing

  const onUploaded = () => {
    setFile(null)
    setError(null)
    setInputKey((key) => key + 1)
    queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
  }

  const submit = () => {
    setError(null)
    if (!resolvedTypeId) {
      setError(t('نوع المستند غير متاح في البيانات المرجعية'))
      return
    }
    if (!file) {
      setError(t('اختر الملف أولاً'))
      return
    }
    if (file.size > SHIPMENT_DOCUMENT_MAX_BYTES) {
      setError(t('حجم الملف يتجاوز 20 ميجابايت'))
      return
    }

    const payload = { document_type_id: resolvedTypeId, file }
    if (document) {
      replaceDoc(
        { documentId: document.id, data: payload },
        {
          onSuccess: onUploaded,
          onError: (err) => setError(firstValidationError(err, t('فشل استبدال المستند'))),
        }
      )
      return
    }
    upload(payload, {
      onSuccess: onUploaded,
      onError: (err) => setError(firstValidationError(err, t('فشل رفع المستند'))),
    })
  }

  return (
    <div className="space-y-2 rounded-md border border-slate-200 p-3">
      <div>
        <h3 className="font-semibold text-slate-800">{title}</h3>
        <p className="text-xs text-slate-500">{description}</p>
      </div>
      {document ? <ExistingFile doc={document} /> : <p className="text-sm text-slate-500">{t('لم يُرفق بعد')}</p>}
      {canWrite && (
        <Can permission="documents.store">
          <div className="space-y-2 border-t border-slate-100 pt-2">
            {typeMissing && (
              <div>
                <Label htmlFor={`entry-doc-type-${kind}`}>{t('نوع المستند')}</Label>
                <DocumentTypeSelect
                  value={fallbackTypeId}
                  onChange={setFallbackTypeId}
                  allowEmpty
                />
              </div>
            )}
            <input
              key={inputKey}
              id={`entry-doc-file-${kind}`}
              type="file"
              className="input w-full max-w-full"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="button" className="btn-primary w-full sm:w-auto" disabled={busy} onClick={submit}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {document ? t('استبدال الملف') : t('رفع الملف')}
            </Button>
          </div>
        </Can>
      )}
    </div>
  )
}

export function EntryDocumentsCard({ shipmentId, canWrite }: EntryDocumentsCardProps) {
  const { data, isLoading } = useShipmentDocuments(shipmentId)
  const { data: typesData, isLoading: typesLoading } = useDocumentTypes({
    per_page: 100,
    status: 'active',
  })
  const documents = getPaginatedItems(data)
  const types = getPaginatedItems(typesData)
  const slottedIds = new Set<number>()

  const slots = ENTRY_DOCUMENT_SLOTS.map((slot) => {
    const catalogType = findEntryDocumentType(types, slot.kind)
    const document = findEntryDocument(documents, slot.kind)
    if (document) slottedIds.add(document.id)
    return {
      ...slot,
      document,
      documentTypeId: document?.document_type_id ?? catalogType?.id ?? null,
      typeMissing: !catalogType && !document?.document_type_id,
    }
  })

  const otherDocuments = documents.filter((doc) => !slottedIds.has(doc.id))

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[var(--shadow-xs)]">
      <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3">
        <h3 className="text-sm font-semibold text-slate-800">{t('مستندات الإدخال')}</h3>
        <p className="mt-0.5 text-xs text-slate-500">
          
          {t('ارفق البيان الجمركي والبوليصة من هنا. الأنواع الأخرى تُعرض للقراءة إن وُجدت.')}
        </p>
      </div>
      <div className="space-y-3 p-4">
        <Can
          permission="documents.index"
          fallback={<p className="text-sm text-slate-500">{t('لا تملك صلاحية عرض المستندات.')}</p>}
        >
          {isLoading || typesLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {slots.map((slot) => (
                <EntryDocumentSlot
                  key={slot.kind}
                  shipmentId={shipmentId}
                  kind={slot.kind}
                  title={slot.title}
                  description={slot.description}
                  canWrite={canWrite}
                  document={slot.document}
                  documentTypeId={slot.documentTypeId}
                  typeMissing={slot.typeMissing}
                />
              ))}
            </div>
          )}
          {otherDocuments.length > 0 && (
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <h3 className="text-sm font-medium text-slate-700">{t('مستندات أخرى')}</h3>
              {otherDocuments.map((doc) => (
                <div key={doc.id} className="space-y-1">
                  <p className="text-xs text-slate-500">
                    {doc.document_type?.name_ar ?? `#${doc.document_type_id}`}
                  </p>
                  <ExistingFile doc={doc} />
                </div>
              ))}
            </div>
          )}
        </Can>
      </div>
    </section>
  )
}
