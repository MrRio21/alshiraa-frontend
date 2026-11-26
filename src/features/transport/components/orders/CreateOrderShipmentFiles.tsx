import { FileText, Loader2, Paperclip } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import type { ShipmentDocument } from '@/features/shipments/types/clearanceWorkflow.type'
import { useShipmentDocuments } from '../../hooks/useTransportDocumentTypes'
import { shipmentDocumentName } from '../../utils/shipmentDocument.helpers'
import type { TransportWorkQueueContainer } from '../../types/transportWorkQueue.type'
import { ShipmentDocumentActions } from '../shared/ShipmentDocumentActions'
import { t } from '@/i18n/t'

interface CreateOrderShipmentFilesProps {
  shipmentId: number
  containers: TransportWorkQueueContainer[]
}

function FileRow({ shipmentId, file }: { shipmentId: number; file: ShipmentDocument }) {
  return (
    <li className="flex items-center gap-2.5 px-3 py-2">
      <FileText className="h-4 w-4 shrink-0 text-slate-400" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-slate-800">{shipmentDocumentName(file)}</p>
        {file.original_name ? (
          <p className="truncate text-[11px] text-slate-400" title={file.original_name}>
            {file.original_name}
          </p>
        ) : null}
      </div>
      <ShipmentDocumentActions shipmentId={shipmentId} document={file} />
    </li>
  )
}

/** Every file registered on the shipment: shipment-level first, then per container. */
export function CreateOrderShipmentFiles({ shipmentId, containers }: CreateOrderShipmentFilesProps) {
  const canList = useAuthStore((state) => state.hasPermission('documents.index'))
  const query = useShipmentDocuments(canList ? shipmentId : 0)

  if (!canList) return null

  const documents = query.data?.data ?? []
  const shipmentFiles = documents.filter((document) => !document.shipment_container_id)
  const containerGroups = containers
    .map((container) => ({
      container,
      files: documents.filter((document) => document.shipment_container_id === container.id),
    }))
    .filter((group) => group.files.length > 0)

  return (
    <section
      className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgb(0_0_0/0.03)]"
      data-testid="create-order-files"
    >
      <header className="flex items-center gap-2.5 border-b border-slate-100 px-4 py-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
          <Paperclip className="h-4 w-4" />
        </span>
        <h2 className="text-sm font-semibold text-slate-900">{t('ملفات الشحنة')}</h2>
        {!query.isLoading && !query.isError ? (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-500">
            {documents.length}
          </span>
        ) : null}
      </header>

      <div className="space-y-3 p-3">
        {query.isLoading ? (
          <div className="flex justify-center py-4">
            <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          </div>
        ) : query.isError ? (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">{t('تعذر تحميل المستندات')}</p>
        ) : documents.length === 0 ? (
          <p className="px-1 py-3 text-center text-xs text-slate-400">{t('لا توجد ملفات مرفقة')}</p>
        ) : (
          <>
            {shipmentFiles.length > 0 ? (
              <div>
                <p className="mb-1 px-1 text-[11px] font-semibold text-slate-500">{t('مرفقات الشحنة')}</p>
                <ul className="divide-y divide-slate-100 rounded-lg border border-slate-100">
                  {shipmentFiles.map((file) => (
                    <FileRow key={file.id} shipmentId={shipmentId} file={file} />
                  ))}
                </ul>
              </div>
            ) : null}
            {containerGroups.map(({ container, files }) => (
              <div key={container.id} data-testid={`create-order-container-files-${container.id}`}>
                <p className="mb-1 px-1 text-[11px] font-semibold text-slate-500">
                  {t('الحاوية')}{' '}
                  <span dir="ltr" className="font-mono text-navy-800 [unicode-bidi:isolate]">
                    {container.container_number || `#${container.id}`}
                  </span>
                </p>
                <ul className="divide-y divide-slate-100 rounded-lg border border-slate-100">
                  {files.map((file) => (
                    <FileRow key={file.id} shipmentId={shipmentId} file={file} />
                  ))}
                </ul>
              </div>
            ))}
          </>
        )}
      </div>
    </section>
  )
}
