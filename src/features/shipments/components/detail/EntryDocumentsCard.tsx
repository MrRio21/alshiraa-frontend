import { useState } from 'react'
import { FileText, Loader2, Paperclip, Upload } from 'lucide-react'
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
import { OpenShipmentDocumentButton } from '../shared/OpenShipmentDocumentButton'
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
  const [pickerOpen, setPickerOpen] = useState(false)
  const resolvedTypeId = documentTypeId ?? fallbackTypeId
  const busy = uploading || replacing

  const onUploaded = () => {
    setFile(null)
    setError(null)
    setInputKey((key) => key + 1)
    setPickerOpen(false)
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
    <div className="py-3 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <FileText className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="font-medium text-slate-800">{title}</p>
            {document ? (
              <p className="truncate text-xs text-slate-500">
                {document.original_name ?? '—'} · {formatBytes(document.file_size)} · {formatShipmentDate(document.created_at)}
              </p>
            ) : (
              <p className="text-xs text-slate-500">{description}</p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {document ? (
            <Can permission="documents.show">
              <OpenShipmentDocumentButton
                shipmentId={shipmentId}
                documentId={document.id}
                filename={document.original_name}
                mode="download"
              />
            </Can>
          ) : (
            <span className="text-xs text-slate-400">{t('لم يُرفق بعد')}</span>
          )}
          {canWrite && (
            <Can permission="documents.store">
              <Button
                type="button"
                variant="outline"
                className="gap-1.5"
                onClick={() => setPickerOpen((open) => !open)}
              >
                <Paperclip className="h-3.5 w-3.5" />
                {document ? t('استبدال') : t('إرفاق')}
              </Button>
            </Can>
          )}
        </div>
      </div>
      {canWrite && pickerOpen && (
        <Can permission="documents.store">
          <div className="mt-3 flex flex-wrap items-end gap-2 rounded-md bg-slate-50 p-3">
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
              className="input min-w-0 flex-1"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            <Button type="button" className="btn-primary" disabled={busy} onClick={submit}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {document ? t('استبدال الملف') : t('رفع الملف')}
            </Button>
          </div>
        </Can>
      )}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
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
          
          {t('ارفق البيان المبدئي والبوليصة من هنا. الأنواع الأخرى تُعرض للقراءة إن وُجدت.')}
        </p>
      </div>
      <div className="px-4 pb-4">
        <Can
          permission="documents.index"
          fallback={<p className="py-4 text-sm text-slate-500">{t('لا تملك صلاحية عرض المستندات.')}</p>}
        >
          {isLoading || typesLoading ? (
            <div className="py-4">
              <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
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
            <div className="divide-y divide-slate-100 border-t border-slate-100 py-3">
              <p className="pb-2 text-xs font-medium text-slate-500">{t('مستندات أخرى')}</p>
              {otherDocuments.map((doc) => (
                <div key={doc.id} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-700">
                      {doc.document_type?.name_ar ?? `#${doc.document_type_id}`}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {doc.original_name ?? '—'} · {formatBytes(doc.file_size)} · {formatShipmentDate(doc.created_at)}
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
                </div>
              ))}
            </div>
          )}
        </Can>
      </div>
    </section>
  )
}
