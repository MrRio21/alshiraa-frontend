import { PodSignatureUploader } from './PodSignatureUploader'
import { PodStampUploader } from './PodStampUploader'
import type { TransportPod } from '../../types/transportPod.type'
import { isPodLocked } from '../../utils/transportPod.helpers'

interface TransportPodAttachmentsProps {
  tripId: number
  orderId?: number
  pod: TransportPod
}

export function TransportPodAttachments({ tripId, orderId, pod }: TransportPodAttachmentsProps) {
  const locked = isPodLocked(pod)
  const attachments = pod.attachments

  return (
    <div className="space-y-6">
      <PodSignatureUploader
        tripId={tripId}
        orderId={orderId}
        signature={attachments?.signature}
        disabled={locked}
      />
      <PodStampUploader
        tripId={tripId}
        orderId={orderId}
        stamp={attachments?.stamp}
        disabled={locked}
      />
    </div>
  )
}
