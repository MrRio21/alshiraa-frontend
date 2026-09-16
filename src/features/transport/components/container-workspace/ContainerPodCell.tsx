import { Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import { TRANSPORT_POD_PERMISSIONS } from '../../constants/transportPod.constants'
import { useDownloadPodPdf } from '../../hooks/useTransportPod'
import {
  hasSignedPod,
  podClientName,
  podContainerNumber,
  podTransactionNumber,
} from '../../utils/transportPod.helpers'
import { movementAllowsFinalCustomerPod } from '../../utils/transportMovement.helpers'
import { workspacePodState, workspacePodStateLabel } from '../../utils/containerWorkspace.helpers'
import type { TransportPod } from '../../types/transportPod.type'
import type { TransportTrip } from '../../types/transportTrip.type'
import { t } from '@/i18n/t'

interface ContainerPodCellProps {
  orderId: number
  trip: TransportTrip | null
  pod: TransportPod | null
  onOpen: () => void
}

export function ContainerPodCell({ orderId, trip, pod, onOpen }: ContainerPodCellProps) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const { mutate: downloadPdf, isPending } = useDownloadPodPdf()
  const state = workspacePodState(pod, trip?.status)
  const canShow = hasPermission(TRANSPORT_POD_PERMISSIONS.show)
  const canUpdate = hasPermission(TRANSPORT_POD_PERMISSIONS.update)
  const canDownload = Boolean(pod && hasPermission(TRANSPORT_POD_PERMISSIONS.download))
  const tripReady =
    trip?.status === 'delivered' || trip?.status === 'completed'
  const allowsFinalPod = movementAllowsFinalCustomerPod(trip)
  const canOpen =
    Boolean(trip) &&
    allowsFinalPod &&
    canShow &&
    (state === 'awaiting_proof' || state === 'confirmed' || (tripReady && canUpdate))

  if (!allowsFinalPod) {
    return null
  }

  return (
    <div className="min-w-0">
      <p className="text-[11px] leading-4 text-slate-400">POD</p>
      <p className="text-sm font-medium text-slate-800">{workspacePodStateLabel(state)}</p>
      {hasSignedPod(pod) ? (
        <p className="text-[11px] text-slate-500">{t('نسخة موقعة مرفوعة')}</p>
      ) : pod && state !== 'none' ? (
        <p className="text-[11px] text-slate-400">{t('النسخة الموقعة غير مرفوعة')}</p>
      ) : null}
      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
        {canDownload && pod && (
          <Can permission={TRANSPORT_POD_PERMISSIONS.download}>
            <button
              type="button"
              className="inline-flex items-center gap-1 font-medium text-navy-700 hover:underline disabled:opacity-50"
              disabled={isPending}
              onClick={() =>
                downloadPdf({
                  orderId,
                  podId: pod.id,
                  tripId: trip?.id,
                  shipmentContainerId: pod.shipment_container_id,
                  fallback: {
                    clientName: podClientName(pod),
                    containerNumber: podContainerNumber(pod),
                    transactionNumber: podTransactionNumber(pod),
                    downloadFilename: pod.download_filename,
                  },
                })
              }
            >
              {isPending && <Loader2 className="h-3 w-3 animate-spin" />}
              
              {t('تنزيل POD')}
            </button>
          </Can>
        )}
        {canOpen && (
          <button
            type="button"
            className="font-medium text-slate-500 hover:text-navy-700 hover:underline"
            onClick={onOpen}
          >
            {state === 'confirmed' ? t('عرض') : t('إثبات التسليم')}
          </button>
        )}
      </div>
    </div>
  )
}
