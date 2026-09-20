import { Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { useShipment } from '@/features/shipments/hooks/useShipments'
import { useTransportTrips } from '@/features/transport/hooks/useTransportTrips'
import { TRANSPORT_TRIP_PERMISSIONS } from '@/features/transport/constants/transportTrip.constants'
import { useTransferShipmentStage } from '../../hooks/useClearanceWorkflow'
import { canHandShipmentToAccountsAfterTransport } from '../../utils/shipmentFinanceHandoff'
import type { ShipmentStage } from '../../types/shipment.type'
import { t } from '@/i18n/t'

export function HandShipmentToAccountsButton({
  shipmentId,
  currentStage,
  orderStatus,
  transportFinished,
  className,
}: {
  shipmentId?: number | null
  currentStage?: ShipmentStage | string | null
  orderStatus?: string | null
  transportFinished?: boolean
  className?: string
}) {
  const canIndexTrips = useAuthStore((state) =>
    state.hasPermission(TRANSPORT_TRIP_PERMISSIONS.index)
  )
  const { data: shipment } = useShipment(shipmentId ?? undefined)
  const enabled = Boolean(shipmentId && shipmentId > 0 && canIndexTrips)
  const tripsQuery = useTransportTrips(
    {
      shipment_id: shipmentId ?? undefined,
      per_page: 100,
      sort_by: 'created_at',
      sort_dir: 'desc',
    },
    enabled
  )
  const trips = getPaginatedItems(tripsQuery.data)
  const tripsKnown = enabled && tripsQuery.isFetched && !tripsQuery.isError
  const stage = currentStage ?? shipment?.current_stage
  const ready = canHandShipmentToAccountsAfterTransport({
    currentStage: stage,
    orderStatus,
    trips: tripsKnown ? trips : undefined,
    tripsKnown,
    transportFinished,
  })
  const { mutate, isPending } = useTransferShipmentStage(shipmentId ?? 0, {
    getSuccessMessage: () => t('تم تسليم الشحنة للحسابات'),
  })

  if (!shipmentId || !ready) return null

  return (
    <Can permission="shipment-stages.transfer">
      <Button
        type="button"
        className={className ?? 'btn-primary btn-sm'}
        disabled={isPending}
        onClick={() => mutate({ to_stage: 'closure' })}
      >
        {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
        {t('تسليم للحسابات')}
      </Button>
    </Can>
  )
}
