import { Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import { TRANSPORT_POD_PERMISSIONS } from '../../constants/transportPod.constants'
import { useDownloadPodPdf } from '../../hooks/useTransportPod'
import {
  podClientName,
  podContainerNumber,
  podTransactionNumber,
} from '../../utils/transportPod.helpers'
import { tripAllowsPodFinalize } from '../../utils/transportTrip.helpers'
import { workspacePodState, workspacePodStateLabel } from '../../utils/containerWorkspace.helpers'
import type { TransportPod } from '../../types/transportPod.type'
import type { TransportTrip } from '../../types/transportTrip.type'

interface ContainerPodCellProps {
  trip: TransportTrip | null
  pod: TransportPod | null
  onOpen: () => void
}

export function ContainerPodCell({ trip, pod, onOpen }: ContainerPodCellProps) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const { mutate: downloadPdf, isPending } = useDownloadPodPdf()
  const state = workspacePodState(pod)
  const canShow = hasPermission(TRANSPORT_POD_PERMISSIONS.show)
  const canStore = hasPermission(TRANSPORT_POD_PERMISSIONS.store)
  const canUpdate = hasPermission(TRANSPORT_POD_PERMISSIONS.update)
  const canDownload = Boolean(
    pod && trip && tripAllowsPodFinalize(trip.status) && hasPermission(TRANSPORT_POD_PERMISSIONS.download)
  )

  const openLabel =
    state === 'none' ? 'إنشاء POD' : state === 'draft' && canUpdate ? 'تعديل POD' : 'فتح POD'

  const canOpen =
    Boolean(trip) &&
    ((state === 'none' && canStore) ||
      (state === 'draft' && (canUpdate || canShow)) ||
      (state === 'finalized' && canShow))

  return (
    <div className="min-w-0">
      <p className="text-[11px] leading-4 text-slate-400">POD</p>
      <p className="text-sm font-medium text-slate-800">{workspacePodStateLabel(state)}</p>
      {trip ? (
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
          {canOpen && (
            <button
              type="button"
              className="font-medium text-slate-500 hover:text-navy-700 hover:underline"
              onClick={onOpen}
            >
              {openLabel}
            </button>
          )}
          {pod && canDownload && (
            <Can permission={TRANSPORT_POD_PERMISSIONS.download}>
              <button
                type="button"
                className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-navy-700 hover:underline disabled:opacity-50"
                disabled={isPending}
                onClick={() =>
                  downloadPdf({
                    tripId: trip.id,
                    orderId: trip.transport_order_id,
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
                تنزيل POD
              </button>
            </Can>
          )}
        </div>
      ) : null}
    </div>
  )
}
