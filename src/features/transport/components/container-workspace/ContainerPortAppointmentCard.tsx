import { useRef } from 'react'
import { CalendarClock, FileText, Loader2, RefreshCw, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import {
  MAX_ATTACHMENT_BYTES,
  useReplaceShipmentDocument,
  useShipmentDocuments,
  useTransportDocumentTypes,
  useUploadShipmentDocument,
} from '../../hooks/useTransportDocumentTypes'
import { PORT_APPOINTMENT_TYPE_CODE } from '../../types/transportShipment.type'
import { formatTransportDateTime } from '../../utils/transportOrder.helpers'
import { ShipmentDocumentActions } from '../shared/ShipmentDocumentActions'
import { t } from '@/i18n/t'

interface ContainerPortAppointmentCardProps {
  shipmentId: number | null | undefined
  shipmentContainerId: number
  /** The container's port (Fasah) appointment time, from the shipment container. */
  appointmentAt?: string | null
}

/** Hidden file input behind an "upload" / "replace" button. */
function FilePickButton({
  label,
  icon,
  busy,
  testId,
  primary,
  onPick,
}: {
  label: string
  icon: 'upload' | 'replace'
  busy: boolean
  testId: string
  primary?: boolean
  onPick: (file: File) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <>
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        data-testid={testId}
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (!file) return
          if (file.size > MAX_ATTACHMENT_BYTES) {
            toast.error(t('حجم الملف أكبر من 20 ميجابايت'))
            return
          }
          onPick(file)
        }}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className={cn(primary ? 'btn-navy' : 'btn-secondary', 'gap-1 rounded-md px-2 py-1 text-[11px]')}
      >
        {busy ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : icon === 'upload' ? (
          <Upload className="h-3 w-3" />
        ) : (
          <RefreshCw className="h-3 w-3" />
        )}
        {label}
      </button>
    </>
  )
}

/**
 * The container's port appointment, up front on the dispatch page: the
 * appointment time and its file, which is uploaded / replaced right here.
 */
export function ContainerPortAppointmentCard({
  shipmentId,
  shipmentContainerId,
  appointmentAt,
}: ContainerPortAppointmentCardProps) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canList = hasPermission('documents.index')
  const canUpload = hasPermission('documents.store')
  const canReplace = hasPermission('documents.update')
  const query = useShipmentDocuments(canList && shipmentId ? shipmentId : 0)
  const typesQuery = useTransportDocumentTypes()
  const upload = useUploadShipmentDocument(shipmentId ?? 0)
  const replace = useReplaceShipmentDocument(shipmentId ?? 0)
  const appointmentType = typesQuery.data?.portAppointment ?? null

  const files = (query.data?.data ?? []).filter(
    (document) =>
      document.document_type?.code === PORT_APPOINTMENT_TYPE_CODE &&
      document.shipment_container_id === shipmentContainerId
  )
  // The attached file is the appointment; a recorded time is shown when there is one.
  const attached = files.length > 0
  const statusText = attached
    ? appointmentAt
      ? formatTransportDateTime(appointmentAt)
      : t('تم إرفاق الموعد')
    : appointmentAt
      ? formatTransportDateTime(appointmentAt)
      : t('لم يُرفق الموعد')

  return (
    <section
      className={cn(
        'flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border px-3 py-2',
        attached ? 'border-navy-100 bg-navy-50/60' : 'border-amber-200 bg-amber-50/70'
      )}
      data-testid="dispatch-port-appointment"
      data-state={attached ? 'attached' : 'missing'}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          className={cn(
            'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg',
            attached ? 'bg-navy-700 text-white' : 'bg-amber-100 text-amber-700'
          )}
        >
          <CalendarClock className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-slate-500">{t('موعد الميناء')}</p>
          <p
            className={cn('text-sm font-bold leading-tight', attached ? 'text-navy-900' : 'text-amber-800')}
            data-testid="dispatch-port-appointment-at"
          >
            {statusText}
          </p>
        </div>
      </div>

      {canList && shipmentId ? (
        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
          {query.isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
          ) : files.length > 0 ? (
            files.map((file) => (
              <div
                key={file.id}
                className="flex min-w-0 items-center gap-1.5 rounded-md border border-navy-100 bg-white px-2 py-1"
              >
                <FileText className="h-3.5 w-3.5 shrink-0 text-navy-600" />
                <span className="min-w-0 max-w-[14rem] truncate text-xs font-medium text-slate-700" title={file.original_name ?? undefined}>
                  {file.original_name || t('ملف موعد الميناء')}
                </span>
                <ShipmentDocumentActions shipmentId={shipmentId} document={file} />
                {canReplace ? (
                  <FilePickButton
                    label={t('استبدال')}
                    icon="replace"
                    busy={replace.isPending && replace.variables?.documentId === file.id}
                    testId={`dispatch-port-appointment-replace-${file.id}`}
                    onPick={(next) => replace.mutate({ documentId: file.id, file: next })}
                  />
                ) : null}
              </div>
            ))
          ) : (
            <>
              {canUpload && appointmentType ? (
                <FilePickButton
                  label={t('رفع ملف الموعد')}
                  icon="upload"
                  primary
                  busy={upload.isPending}
                  testId="dispatch-port-appointment-upload"
                  onPick={(file) =>
                    upload.mutate({ typeId: appointmentType.id, file, containerId: shipmentContainerId })
                  }
                />
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </section>
  )
}
