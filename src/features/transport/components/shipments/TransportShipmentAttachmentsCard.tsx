import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, Loader2, Paperclip, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { axiosInstance, getErrorMessage } from '@/lib/axios'
import { normalizePaginatedResponse, type LaravelPaginatedPayload } from '@/lib/normalizePagination'
import { shipmentKeys } from '@/lib/query-keys'
import { shipmentDocumentService } from '@/features/shipments/api/clearanceWorkflowServices'
import { openShipmentDocumentFile } from '@/features/shipments/utils/openShipmentDocument'
import type { DocumentType } from '@/features/document-types/types/documentType.type'
import { getLocale } from '@/i18n/locale'
import { t } from '@/i18n/t'
import { FormSectionCard } from '../shared/FormSectionCard'
import { TRANSPORT_ATTACHMENT_TYPE_CODES } from '../../types/transportShipment.type'

const MAX_FILE_BYTES = 20 * 1024 * 1024

async function fetchTransportDocumentTypes(): Promise<DocumentType[]> {
  const res = await axiosInstance.get<LaravelPaginatedPayload<DocumentType>>('/document-types', {
    params: { per_page: 100 },
    skipGlobalErrorHandler: true,
  })
  const codes: readonly string[] = TRANSPORT_ATTACHMENT_TYPE_CODES
  return normalizePaginatedResponse(res.data)
    .data.filter((type) => type.code != null && codes.includes(type.code))
    .sort((a, b) => codes.indexOf(a.code!) - codes.indexOf(b.code!))
}

interface Props {
  shipmentId: number
  canUpload: boolean
}

/** Transport notice, exit permit and transport order — uploaded as files. */
export function TransportShipmentAttachmentsCard({ shipmentId, canUpload }: Props) {
  const queryClient = useQueryClient()

  const typesQuery = useQuery({
    queryKey: ['document-types', 'transport-attachments'],
    queryFn: fetchTransportDocumentTypes,
    staleTime: 5 * 60_000,
  })

  const documentsQuery = useQuery({
    queryKey: shipmentKeys.documents(shipmentId),
    queryFn: () => shipmentDocumentService.list(shipmentId, { skipGlobalErrorHandler: true }),
    enabled: shipmentId > 0,
  })

  const upload = useMutation({
    mutationFn: ({ typeId, file }: { typeId: number; file: File }) =>
      shipmentDocumentService.upload(shipmentId, { document_type_id: typeId, file }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: shipmentKeys.documents(shipmentId) })
      toast.success(t('تم رفع المرفق'))
    },
    onError: (error) => toast.error(getErrorMessage(error, t('تعذر رفع المرفق'))),
  })

  const types = typesQuery.data ?? []
  const documents = documentsQuery.data?.data ?? []

  return (
    <FormSectionCard icon={<Paperclip className="h-5 w-5" />} title={t('المرفقات')}>
      {typesQuery.isLoading || documentsQuery.isLoading ? (
        <div className="flex justify-center py-6">
          <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
        </div>
      ) : typesQuery.isError ? (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {t('تعذر تحميل أنواع المرفقات — تحقق من صلاحية document-types.index')}
        </p>
      ) : (
        <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
          {types.map((type) => (
            <AttachmentRow
              key={type.id}
              shipmentId={shipmentId}
              type={type}
              files={documents.filter((document) => document.document_type_id === type.id)}
              canUpload={canUpload}
              isUploading={upload.isPending && upload.variables?.typeId === type.id}
              onUpload={(file) => upload.mutate({ typeId: type.id, file })}
            />
          ))}
          {types.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-slate-400">{t('لا توجد أنواع مرفقات معرّفة')}</p>
          ) : null}
        </div>
      )}
    </FormSectionCard>
  )
}

function AttachmentRow({
  shipmentId,
  type,
  files,
  canUpload,
  isUploading,
  onUpload,
}: {
  shipmentId: number
  type: DocumentType
  files: { id: number; original_name: string | null; created_at?: string | null }[]
  canUpload: boolean
  isUploading: boolean
  onUpload: (file: File) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [opening, setOpening] = useState<number | null>(null)

  const label = getLocale() === 'en' ? type.name_en || type.name_ar : type.name_ar

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-3">
      <div className="min-w-0 space-y-1">
        <p className="text-sm font-semibold text-slate-700">{label}</p>
        {files.length === 0 ? (
          <p className="text-xs text-slate-400">{t('لم يُرفع بعد')}</p>
        ) : (
          <ul className="space-y-0.5">
            {files.map((file) => (
              <li key={file.id}>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-xs text-navy-700 hover:underline"
                  disabled={opening === file.id}
                  onClick={async () => {
                    setOpening(file.id)
                    try {
                      await openShipmentDocumentFile({ shipmentId, documentId: file.id, filename: file.original_name })
                    } catch (error) {
                      toast.error(getErrorMessage(error, t('تعذر فتح المرفق')))
                    } finally {
                      setOpening(null)
                    }
                  }}
                >
                  {opening === file.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Eye className="h-3 w-3" />}
                  <span dir="ltr">{file.original_name ?? `#${file.id}`}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {canUpload ? (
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
              if (file.size > MAX_FILE_BYTES) {
                toast.error(t('حجم الملف يتجاوز 20 ميجابايت'))
                return
              }
              onUpload(file)
            }}
          />
          <button
            type="button"
            className="btn-secondary btn-sm inline-flex items-center gap-1"
            disabled={isUploading}
            onClick={() => inputRef.current?.click()}
          >
            {isUploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
            {files.length > 0 ? t('رفع ملف آخر') : t('رفع')}
          </button>
        </>
      ) : null}
    </div>
  )
}
