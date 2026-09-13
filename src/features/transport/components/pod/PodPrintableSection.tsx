import { Loader2 } from 'lucide-react'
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
import { t } from '@/i18n/t'

interface PodPrintableSectionProps {
  pod: TransportPod
  orderId: number
  tripId?: number
  shipmentContainerId?: number | null
  /** Compact finalized strip: label + download only */
  minimal?: boolean
}

function pdfFallback(pod: TransportPod): TransportPodPdfFallbackContext {
  return {
    clientName: podClientName(pod),
    containerNumber: podContainerNumber(pod),
    transactionNumber: podTransactionNumber(pod),
    downloadFilename: pod.download_filename,
  }
}

/** Compact ~56–72px printable POD action bar — not a card. */
export function PodPrintableSection({
  pod,
  orderId,
  tripId,
  shipmentContainerId,
  minimal = false,
}: PodPrintableSectionProps) {
  const { mutate: downloadPdf, isPending } = useDownloadPodPdf()

  return (
    <div className="flex min-h-[56px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:min-h-[64px]">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-900">{t('POD جاهزة للطباعة')}</p>
        {!minimal && (
          <p className="mt-0.5 text-xs text-slate-500">
            
            {t('يمكن تنزيلها وإعطاؤها للسائق قبل التسليم')}
          </p>
        )}
      </div>
      <Can permission={TRANSPORT_POD_PERMISSIONS.download}>
        <Button
          type="button"
          size="sm"
          disabled={isPending}
          onClick={() =>
            downloadPdf({
              orderId,
              podId: pod.id,
              tripId,
              shipmentContainerId: shipmentContainerId ?? pod.shipment_container_id,
              fallback: pdfFallback(pod),
            })
          }
        >
          {isPending ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : null}
          
          {t('تنزيل POD')}
        </Button>
      </Can>
    </div>
  )
}
