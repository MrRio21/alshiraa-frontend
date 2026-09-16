import { Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { TransportPodWorkspace } from '../pod/TransportPodSection'
import { useTransportPod } from '../../hooks/useTransportPod'
import { containerNumberLabel } from '../../utils/containerWorkspace.helpers'
import { isYardDestination } from '../../utils/transportMovement.helpers'
import type { TransportTrip } from '../../types/transportTrip.type'
import { t } from '@/i18n/t'

interface ContainerPodDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  trip: TransportTrip
  shipmentContainerId: number
  containerNumber?: string | null
}

export function ContainerPodDialog({
  open,
  onOpenChange,
  trip,
  shipmentContainerId,
  containerNumber,
}: ContainerPodDialogProps) {
  const yardMovement = isYardDestination(trip)
  const { data: pod, isLoading } = useTransportPod(
    trip.id,
    open && !yardMovement,
    shipmentContainerId
  )
  const titleNumber = containerNumberLabel({
    container_number: containerNumber,
    shipment_container_id: shipmentContainerId,
  })

  if (yardMovement) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md" data-testid="yard-pod-hidden">
          <DialogHeader>
            <DialogTitle>{t('حركة ساحة')}</DialogTitle>
            <DialogDescription>{t('هذه حركة ساحة وليست تسليماً للعميل.')}</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="break-all pe-8">
            {t('إثبات التسليم')}{' '}
            <span className="font-mono font-semibold tracking-wide" dir="ltr">
              {titleNumber}
            </span>
          </DialogTitle>
          <DialogDescription className="sr-only">{t('إثبات تسليم الحاوية')}</DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
          </div>
        ) : (
          <TransportPodWorkspace
            trip={trip}
            pod={pod ?? null}
            shipmentContainerId={shipmentContainerId}
            formId={`workspace-pod-${trip.id}-${shipmentContainerId}`}
            showContainerDetails
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
