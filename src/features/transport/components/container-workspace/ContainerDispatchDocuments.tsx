import { FileText, Loader2, Paperclip } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import { useShipmentDocuments } from '../../hooks/useTransportDocumentTypes'
import { PORT_APPOINTMENT_TYPE_CODE } from '../../types/transportShipment.type'
import { shipmentDocumentName } from '../../utils/shipmentDocument.helpers'
import { ShipmentDocumentActions } from '../shared/ShipmentDocumentActions'
import { t } from '@/i18n/t'

interface ContainerDispatchDocumentsProps {
  shipmentId: number | null | undefined
  shipmentContainerId: number
}

/** Files the driver needs to see on top of the list, in this order. */
const KEY_DOCUMENTS: { code: string; label: string; scope: 'container' | 'shipment' }[] = [
  { code: 'customs_declaration', label: 'البيان', scope: 'shipment' },
  { code: 'client_pod', label: 'POD الحاوية', scope: 'container' },
  { code: 'exit_permit', label: 'تصريح الخروج', scope: 'shipment' },
]

/**
 * Every file attached to this container and its shipment, read-only, so the
 * employee preparing the movement has the customs declaration, the container
 * POD and the exit permit at hand. Files of the shipment's other containers
 * are left out, and the port appointment has its own card on the page.
 */
export function ContainerDispatchDocuments({ shipmentId, shipmentContainerId }: ContainerDispatchDocumentsProps) {
  const canList = useAuthStore((state) => state.hasPermission('documents.index'))
  const query = useShipmentDocuments(canList && shipmentId ? shipmentId : 0)

  if (!canList || !shipmentId) return null

  const documents = (query.data?.data ?? []).filter(
    (document) =>
      document.document_type?.code !== PORT_APPOINTMENT_TYPE_CODE &&
      (!document.shipment_container_id || document.shipment_container_id === shipmentContainerId)
  )

  const keyIds = new Set<number>()
  const keySlots = KEY_DOCUMENTS.map((slot) => {
    const files = documents.filter(
      (document) =>
        document.document_type?.code === slot.code &&
        (slot.scope === 'shipment'
          ? !document.shipment_container_id
          : document.shipment_container_id === shipmentContainerId)
    )
    files.forEach((file) => keyIds.add(file.id))
    return { ...slot, files }
  })
  const otherFiles = documents.filter((document) => !keyIds.has(document.id))

  return (
    <section
      className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgb(0_0_0/0.03)]"
      data-testid="dispatch-documents"
    >
      <div className="mb-3 flex items-center gap-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
          <Paperclip className="h-3.5 w-3.5" />
        </span>
        <h2 className="text-sm font-semibold text-slate-800">{t('المستندات المرفقة')}</h2>
        {!query.isLoading && !query.isError ? (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-500">
            {documents.length}
          </span>
        ) : null}
      </div>

      {query.isLoading ? (
        <div className="flex justify-center py-4">
          <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
        </div>
      ) : query.isError ? (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">{t('تعذر تحميل المستندات')}</p>
      ) : (
        <div className="space-y-3">
          <div className="grid gap-2">
            {keySlots.map((slot) => (
              <div
                key={slot.code}
                className={cn(
                  'rounded-lg border px-3 py-2.5',
                  slot.files.length ? 'border-navy-100 bg-navy-50/60' : 'border-dashed border-slate-200 bg-white'
                )}
                data-testid={`dispatch-document-slot-${slot.code}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-navy-800">{t(slot.label)}</p>
                  {slot.files.length ? null : (
                    <span className="text-[11px] text-slate-400">{t('غير مرفق')}</span>
                  )}
                </div>
                {slot.files.map((file) => (
                  <div key={file.id} className="mt-1.5 flex items-center justify-between gap-2">
                    <p className="min-w-0 truncate text-[11px] text-slate-600" title={file.original_name ?? undefined}>
                      {file.original_name || shipmentDocumentName(file)}
                    </p>
                    <ShipmentDocumentActions shipmentId={shipmentId} document={file} tone="light" />
                  </div>
                ))}
              </div>
            ))}
          </div>

          {otherFiles.length ? (
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-100">
              {otherFiles.map((file) => (
                <li key={file.id} className="flex items-center gap-2.5 px-3 py-2">
                  <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-slate-800">{shipmentDocumentName(file)}</p>
                    <p className="truncate text-[11px] text-slate-400">
                      {file.shipment_container_id ? t('مرفق الحاوية') : t('مرفق الشحنة')}
                      {file.original_name ? ` · ${file.original_name}` : ''}
                    </p>
                  </div>
                  <ShipmentDocumentActions shipmentId={shipmentId} document={file} />
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
    </section>
  )
}
