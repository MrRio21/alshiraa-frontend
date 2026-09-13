import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { TRANSPORT_POD_PERMISSIONS } from '../../constants/transportPod.constants'
import { useDownloadPodPdf, useTransportPodsForOrder } from '../../hooks/useTransportPod'
import {
  podClientName,
  podTransactionNumber,
} from '../../utils/transportPod.helpers'
import { t } from '@/i18n/t'


interface OrderPodDownloadButtonProps {
  orderId: number
  enabled?: boolean
  variant?: 'default' | 'outline' | 'ghost'
  size?: 'default' | 'sm'
}

/** Compact order-level printable POD action (Air / Bulk / General — no container language). */
export function OrderPodDownloadButton({
  orderId,
  enabled = true,
  variant = 'outline',
  size = 'default',
}: OrderPodDownloadButtonProps) {
  const { data: pods, isLoading } = useTransportPodsForOrder(orderId, enabled && orderId > 0)
  const { mutate: downloadPdf, isPending } = useDownloadPodPdf()
  const pod = pods?.find((row) => row.shipment_container_id == null) ?? pods?.[0] ?? null

  if (!enabled) return null

  return (
    <Can permission={TRANSPORT_POD_PERMISSIONS.download}>
      <Button
        type="button"
        variant={variant}
        size={size}
        disabled={isLoading || isPending || !pod}
        onClick={() => {
          if (!pod) return
          downloadPdf({
            orderId,
            podId: pod.id,
            fallback: {
              clientName: podClientName(pod),
              transactionNumber: podTransactionNumber(pod),
              downloadFilename: pod.download_filename,
            },
          })
        }}
      >
        {(isLoading || isPending) && <Loader2 className="ms-2 h-4 w-4 animate-spin" />}
        
        {t('تنزيل POD')}
      </Button>
    </Can>
  )
}
