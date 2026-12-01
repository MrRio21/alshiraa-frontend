import { Loader2, Send } from 'lucide-react'
import { formatBusinessDateTime } from '@/lib/businessTime'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { TRANSPORT_POD_PERMISSIONS } from '../../constants/transportPod.constants'
import { useDownloadPodPdf, useSendPodToDriver } from '../../hooks/useTransportPod'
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
  const { mutate: sendToDriver, isPending: isSending } = useSendPodToDriver()

  return (
    <div className="flex min-h-[56px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:min-h-[64px]">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-900">{t('POD جاهزة للطباعة')}</p>
        {pod.sent_to_driver_at ? (
          <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-[#22774F]">
            <Send className="h-3 w-3" />
            {t('أُرسلت للسائق')}{' '}
            <span className="font-mono">{formatBusinessDateTime(pod.sent_to_driver_at)}</span>
          </p>
        ) : (
          !minimal && (
            <p className="mt-0.5 text-xs text-slate-500">
              {t('يمكن تنزيلها وإعطاؤها للسائق قبل التسليم')}
            </p>
          )
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
      <Can permission={TRANSPORT_POD_PERMISSIONS.sendToDriver}>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={isSending}
          title={t('السائق يراها في صفحة الرحلة ويصله إشعار')}
          onClick={() => sendToDriver({ orderId, podId: pod.id, tripId })}
        >
          {isSending ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : <Send className="ms-2 h-4 w-4" />}
          {pod.sent_to_driver_at ? t('إعادة الإرسال للسائق') : t('إرسال للسائق')}
        </Button>
      </Can>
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
    </div>
  )
}
