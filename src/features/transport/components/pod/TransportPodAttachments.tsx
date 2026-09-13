import { PodSignatureUploader } from './PodSignatureUploader'
import { PodStampUploader } from './PodStampUploader'
import type { TransportPod } from '../../types/transportPod.type'
import { isPodLocked } from '../../utils/transportPod.helpers'
import { t } from '@/i18n/t'

interface TransportPodAttachmentsProps {
  tripId: number
  orderId?: number
  shipmentContainerId?: number | null
  pod: TransportPod
}

export function TransportPodAttachments({
  tripId,
  orderId,
  shipmentContainerId,
  pod,
}: TransportPodAttachmentsProps) {
  const locked = isPodLocked(pod)
  const containerId = shipmentContainerId ?? pod.shipment_container_id ?? undefined

  return (
    <div className="space-y-2">
      <p className="text-[11px] text-slate-400">{t('توقيع وختم المستلم — JPEG / PNG / WEBP حتى 5 ميجابايت')}</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <PodSignatureUploader
          tripId={tripId}
          orderId={orderId}
          shipmentContainerId={containerId}
          signature={pod.signature}
          disabled={locked}
        />
        <PodStampUploader
          tripId={tripId}
          orderId={orderId}
          shipmentContainerId={containerId}
          stamp={pod.stamp}
          disabled={locked}
        />
      </div>
    </div>
  )
}
