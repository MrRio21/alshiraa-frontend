import { Download, FileText, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { formatTransportDateTime } from '../../utils/transportOrder.helpers'
import { TRANSPORT_POD_PERMISSIONS } from '../../constants/transportPod.constants'
import { useDownloadPodPdf } from '../../hooks/useTransportPod'
import type { TransportPod, TransportPodPdfFallbackContext } from '../../types/transportPod.type'
import {
  podClientName,
  podContainerNumber,
  podTransactionNumber,
} from '../../utils/transportPod.helpers'
import { tripAllowsPodFinalize } from '../../utils/transportTrip.helpers'
import type { TransportTrip } from '../../types/transportTrip.type'

interface PodPdfActionsProps {
  pod: TransportPod
  trip: TransportTrip
  orderId?: number
  shipmentContainerId?: number | null
}

export function PodPdfActions({
  pod,
  trip,
  orderId,
  shipmentContainerId,
}: PodPdfActionsProps) {
  const { mutate: downloadPdf, isPending: isDownloading } = useDownloadPodPdf()
  const tripReady = tripAllowsPodFinalize(trip.status)
  const containerId = shipmentContainerId ?? pod.shipment_container_id ?? undefined
  const fallback: TransportPodPdfFallbackContext = {
    clientName: podClientName(pod),
    containerNumber: podContainerNumber(pod),
    transactionNumber: podTransactionNumber(pod),
    downloadFilename: pod.download_filename,
  }

  return (
    <div className="space-y-3 rounded-md border border-slate-200 bg-slate-50/60 p-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h3 className="font-medium text-slate-800 flex items-center gap-2">
            <FileText className="h-4 w-4 text-navy-700" />
            ملف إثبات التسليم
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            التنزيل يعيد توليد الملف من أحدث بيانات إثبات التسليم. توليد الملف لا يمنع التعديل.
          </p>
          {pod.pdf_generated_at && (
            <p className="text-xs text-slate-500 mt-2">
              آخر تجهيز: {formatTransportDateTime(pod.pdf_generated_at)}
            </p>
          )}
          {!tripReady && (
            <p className="text-sm text-amber-800 mt-2">
              يتوفر تنزيل الملف بعد تسليم الرحلة أو إكمالها.
            </p>
          )}
        </div>

        <Can permission={TRANSPORT_POD_PERMISSIONS.download}>
          <Button
            type="button"
            size="sm"
            disabled={isDownloading || !tripReady}
            onClick={() =>
              downloadPdf({
                tripId: trip.id,
                orderId,
                shipmentContainerId: containerId,
                fallback,
              })
            }
          >
            {isDownloading ? (
              <Loader2 className="h-4 w-4 animate-spin ml-2" />
            ) : (
              <Download className="h-4 w-4 ml-2" />
            )}
            تنزيل POD
          </Button>
        </Can>
      </div>
    </div>
  )
}
