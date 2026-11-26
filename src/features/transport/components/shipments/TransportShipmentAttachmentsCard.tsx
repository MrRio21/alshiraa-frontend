import { useRef, useState } from 'react'
import { Eye, FilePlus2, Loader2, Paperclip, RefreshCw, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { openShipmentDocumentFile } from '@/features/shipments/utils/openShipmentDocument'
import type { ShipmentDocument } from '@/features/shipments/types/clearanceWorkflow.type'
import type { DocumentType } from '@/features/document-types/types/documentType.type'
import { t } from '@/i18n/t'
import { FormSectionCard } from '../shared/FormSectionCard'
import {
  documentTypeLabel,
  MAX_ATTACHMENT_BYTES,
  useShipmentDocumentActions,
  useShipmentDocuments,
  useTransportDocumentTypes,
} from '../../hooks/useTransportDocumentTypes'

/** What the current user may do with a shipment's files. */
export interface AttachmentAccess {
  canUpload: boolean
  canReplace: boolean
  canDelete: boolean
}

interface Props {
  shipmentId: number
  access: AttachmentAccess
}

/** Shipment-level files: customs declaration, exit permit, transport order, return email, transport notice + extra files. */
export function TransportShipmentAttachmentsCard({ shipmentId, access }: Props) {
  const typesQuery = useTransportDocumentTypes()
  const documentsQuery = useShipmentDocuments(shipmentId)
  const actions = useShipmentDocumentActions(shipmentId)

  const types = typesQuery.data?.shipment ?? []
  const otherType = typesQuery.data?.other ?? null
  // Container files (client POD, Fasah appointment, their extras) are listed under their container.
  const documents = (documentsQuery.data?.data ?? []).filter((document) => !document.shipment_container_id)

  return (
    <FormSectionCard icon={<Paperclip className="h-5 w-5" />} title={t('مرفقات الشحنة')}>
      {typesQuery.isLoading || documentsQuery.isLoading ? (
        <div className="flex justify-center py-6">
          <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
        </div>
      ) : typesQuery.isError ? (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {t('تعذر تحميل أنواع المرفقات — تحقق من صلاحية document-types.index')}
        </p>
      ) : (
        <div className="space-y-4">
          <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {types.map((type) => (
              <AttachmentRow
                key={type.id}
                shipmentId={shipmentId}
                type={type}
                files={documents.filter((document) => document.document_type_id === type.id)}
                access={access}
                isUploading={actions.upload.isPending && actions.upload.variables?.typeId === type.id}
                onUpload={(file) => actions.upload.mutate({ typeId: type.id, file })}
                onReplace={(documentId, file) => actions.replace.mutate({ documentId, file })}
                onDelete={(documentId) => actions.remove.mutate(documentId)}
                replacingId={actions.replacingId}
                deletingId={actions.deletingId}
              />
            ))}
            {types.length === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-slate-400">{t('لا توجد أنواع مرفقات معرّفة')}</p>
            ) : null}
          </div>

          {otherType ? (
            <ExtraFilesSection
              shipmentId={shipmentId}
              files={documents.filter((document) => document.document_type_id === otherType.id)}
              access={access}
              isAdding={actions.upload.isPending && actions.upload.variables?.typeId === otherType.id}
              onAdd={(title, file) => actions.upload.mutate({ typeId: otherType.id, file, title })}
              onReplace={(documentId, file) => actions.replace.mutate({ documentId, file })}
              onDelete={(documentId) => actions.remove.mutate(documentId)}
              replacingId={actions.replacingId}
              deletingId={actions.deletingId}
            />
          ) : null}
        </div>
      )}
    </FormSectionCard>
  )
}

interface FileActionsProps {
  shipmentId: number
  file: Pick<ShipmentDocument, 'id' | 'original_name' | 'title'>
  access: AttachmentAccess
  onReplace: (documentId: number, file: File) => void
  onDelete: (documentId: number) => void
  replacingId: number | null
  deletingId: number | null
  /** Show the typed name (extra files) before the file name. */
  showTitle?: boolean
}

/** One stored file: open it, replace it with a new one, or delete it. */
export function FileLine({
  shipmentId,
  file,
  access,
  onReplace,
  onDelete,
  replacingId,
  deletingId,
  showTitle = false,
}: FileActionsProps) {
  const replaceRef = useRef<HTMLInputElement>(null)
  const [opening, setOpening] = useState(false)
  const busy = replacingId === file.id || deletingId === file.id

  return (
    <li className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        className="inline-flex min-w-0 items-center gap-1 text-xs text-navy-700 hover:underline"
        disabled={opening}
        onClick={async () => {
          setOpening(true)
          try {
            await openShipmentDocumentFile({ shipmentId, documentId: file.id, filename: file.original_name })
          } catch (error) {
            toast.error(getErrorMessage(error, t('تعذر فتح المرفق')))
          } finally {
            setOpening(false)
          }
        }}
      >
        {opening ? <Loader2 className="h-3 w-3 animate-spin" /> : <Eye className="h-3 w-3" />}
        {showTitle && file.title ? <span className="font-semibold">{file.title}</span> : null}
        <span dir="ltr" className={cn('truncate', showTitle && file.title && 'text-slate-500')}>
          {file.original_name ?? `#${file.id}`}
        </span>
      </button>

      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" /> : null}

      {access.canReplace && !busy ? (
        <>
          <input
            ref={replaceRef}
            type="file"
            className="hidden"
            accept=".pdf,image/*"
            onChange={(event) => {
              const picked = event.target.files?.[0]
              event.target.value = ''
              if (!picked) return
              if (picked.size > MAX_ATTACHMENT_BYTES) {
                toast.error(t('حجم الملف يتجاوز 20 ميجابايت'))
                return
              }
              onReplace(file.id, picked)
            }}
          />
          <button
            type="button"
            title={t('استبدال الملف')}
            aria-label={t('استبدال الملف')}
            onClick={() => replaceRef.current?.click()}
            className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-navy-50 hover:text-navy-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </>
      ) : null}

      {access.canDelete && !busy ? (
        <button
          type="button"
          title={t('حذف الملف')}
          aria-label={t('حذف الملف')}
          onClick={() => {
            if (window.confirm(t('حذف هذا الملف نهائيًا؟'))) onDelete(file.id)
          }}
          className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </li>
  )
}

function UploadButton({
  label,
  isUploading,
  onPick,
  canOpen,
}: {
  label: string
  isUploading: boolean
  onPick: (file: File) => void
  /** Checked before the file dialog opens (e.g. a name is required first). */
  canOpen?: () => boolean
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <>
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept=".pdf,image/*"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (!file) return
          if (file.size > MAX_ATTACHMENT_BYTES) {
            toast.error(t('حجم الملف يتجاوز 20 ميجابايت'))
            return
          }
          onPick(file)
        }}
      />
      <button
        type="button"
        className="btn-secondary btn-sm inline-flex items-center gap-1"
        disabled={isUploading}
        onClick={() => {
          if (canOpen && !canOpen()) return
          inputRef.current?.click()
        }}
      >
        {isUploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
        {label}
      </button>
    </>
  )
}

export function AttachmentRow({
  shipmentId,
  type,
  files,
  access,
  isUploading,
  onUpload,
  onReplace,
  onDelete,
  replacingId,
  deletingId,
  compact = false,
}: {
  shipmentId: number
  type: DocumentType
  files: ShipmentDocument[]
  access: AttachmentAccess
  isUploading: boolean
  onUpload: (file: File) => void
  onReplace: (documentId: number, file: File) => void
  onDelete: (documentId: number) => void
  replacingId: number | null
  deletingId: number | null
  compact?: boolean
}) {
  return (
    <div
      className={
        compact
          ? 'flex flex-wrap items-center justify-between gap-2 py-2'
          : 'flex flex-wrap items-center justify-between gap-3 px-3 py-3'
      }
    >
      <div className="min-w-0 space-y-1">
        <p className={compact ? 'text-xs font-semibold text-slate-600' : 'text-sm font-semibold text-slate-700'}>
          {documentTypeLabel(type)}
        </p>
        {files.length === 0 ? (
          <p className="text-xs text-slate-400">{t('لم يُرفع بعد')}</p>
        ) : (
          <ul className="space-y-0.5">
            {files.map((file) => (
              <FileLine
                key={file.id}
                shipmentId={shipmentId}
                file={file}
                access={access}
                onReplace={onReplace}
                onDelete={onDelete}
                replacingId={replacingId}
                deletingId={deletingId}
              />
            ))}
          </ul>
        )}
      </div>
      {access.canUpload ? (
        <UploadButton
          label={files.length > 0 ? t('رفع ملف آخر') : t('رفع')}
          isUploading={isUploading}
          onPick={onUpload}
        />
      ) : null}
    </div>
  )
}

/**
 * Extra files: the employee types a name, picks the file, and it is stored
 * as an "other attachment" (on the shipment or on one container).
 */
export function ExtraFilesSection({
  shipmentId,
  files,
  access,
  isAdding,
  onAdd,
  onReplace,
  onDelete,
  replacingId,
  deletingId,
  compact = false,
}: {
  shipmentId: number
  files: ShipmentDocument[]
  access: AttachmentAccess
  isAdding: boolean
  onAdd: (title: string, file: File) => void
  onReplace: (documentId: number, file: File) => void
  onDelete: (documentId: number) => void
  replacingId: number | null
  deletingId: number | null
  compact?: boolean
}) {
  const [title, setTitle] = useState('')
  const [error, setError] = useState<string | null>(null)

  return (
    <div className={cn('rounded-lg border border-dashed border-slate-300', compact ? 'p-2.5' : 'p-3')}>
      <p className={cn('mb-2 flex items-center gap-1.5 font-semibold text-slate-600', compact ? 'text-xs' : 'text-sm')}>
        <FilePlus2 className="h-4 w-4" />
        {t('ملفات إضافية')}
      </p>

      {files.length > 0 ? (
        <ul className="mb-2 space-y-1">
          {files.map((file) => (
            <FileLine
              key={file.id}
              shipmentId={shipmentId}
              file={file}
              access={access}
              onReplace={onReplace}
              onDelete={onDelete}
              replacingId={replacingId}
              deletingId={deletingId}
              showTitle
            />
          ))}
        </ul>
      ) : (
        <p className="mb-2 text-xs text-slate-400">{t('لا توجد ملفات إضافية')}</p>
      )}

      {access.canUpload ? (
        <div className="flex flex-wrap items-start gap-2">
          <div className="space-y-1">
            <Input
              value={title}
              onChange={(event) => {
                setTitle(event.target.value)
                setError(null)
              }}
              placeholder={t('اسم الملف')}
              className="h-8 w-56 text-sm"
              maxLength={255}
            />
            {error ? <p className="text-xs text-red-500">{error}</p> : null}
          </div>
          <UploadButton
            label={t('اختيار الملف ورفعه')}
            isUploading={isAdding}
            canOpen={() => {
              if (title.trim()) return true
              setError(t('اكتب اسم الملف أولًا'))
              return false
            }}
            onPick={(file) => {
              onAdd(title.trim(), file)
              setTitle('')
            }}
          />
        </div>
      ) : null}
    </div>
  )
}
