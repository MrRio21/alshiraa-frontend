import { Download, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { TRANSPORT_POD_PERMISSIONS } from '../../constants/transportPod.constants'
import { useDownloadPodPdf } from '../../hooks/useTransportPod'
import type { TransportPod, TransportPodPdfFallbackContext } from '../../types/transportPod.type'
import {
  podClientName,
  podContainerNumber,
  podTransactionNumber,
} from '../../utils/transportPod.helpers'
import type { TransportTrip } from '../../types/transportTrip.type'
import { t } from '@/i18n/t'


interface PodPdfActionsProps {
  pod: TransportPod
  trip?: TransportTrip | null
  orderId?: number
  shipmentContainerId?: number | null
}

/** Compact printable POD download — generate-if-needed handled by Backend download. */
export function PodPdfActions({
  pod,
  trip,
  orderId,
  shipmentContainerId,
}: PodPdfActionsProps) {
  const { mutate: downloadPdf, isPending: isDownloading } = useDownloadPodPdf()
  const resolvedOrderId = orderId ?? pod.transport_order_id ?? trip?.transport_order_id
  const containerId = shipmentContainerId ?? pod.shipment_container_id ?? undefined
  const fallback: TransportPodPdfFallbackContext = {
    clientName: podClientName(pod),
    containerNumber: podContainerNumber(pod),
    transactionNumber: podTransactionNumber(pod),
    downloadFilename: pod.download_filename,
  }

  return (
    <Can permission={TRANSPORT_POD_PERMISSIONS.download}>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={isDownloading || (!resolvedOrderId && !trip?.id)}
        onClick={() =>
          downloadPdf({
            orderId: resolvedOrderId ?? undefined,
            podId: pod.id,
            tripId: trip?.id,
            shipmentContainerId: containerId,
            fallback,
          })
        }
      >
        {isDownloading ? (
          <Loader2 className="h-4 w-4 animate-spin ms-2" />
        ) : (
          <Download className="h-4 w-4 ms-2" />
        )}
        
        {t('تنزيل POD')}
      </Button>
    </Can>
  )
}
