import { Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { useShipment } from '@/features/transport/hooks/useShipments'
import { useTransportTrips } from '@/features/transport/hooks/useTransportTrips'
import { useTransportOrderBillingReadiness } from '@/features/transport/hooks/useTransportOrders'
import { TRANSPORT_ORDER_PERMISSIONS } from '@/features/transport/constants/transportOrder.constants'
import { getBillingRequirementLabel, isEmptyReturnRequirement } from '@/features/transport/constants/billingReadiness.constants'
import { TRANSPORT_TRIP_PERMISSIONS } from '@/features/transport/constants/transportTrip.constants'
import { useTransferShipmentStage } from '../../hooks/useShipmentWorkflow'
import { canHandShipmentToAccountsAfterTransport } from '../../utils/shipmentFinanceHandoff'
import type { ShipmentStage } from '../../types/shipment.type'
import { t } from '@/i18n/t'

export function HandShipmentToAccountsButton({
  shipmentId,
  orderId,
  currentStage,
  orderStatus,
  transportFinished,
  className,
}: {
  shipmentId?: number | null
  /** The order whose readiness (PODs, empties) the server checks: when given, the button waits for it. */
  orderId?: number | null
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
  const canViewReadiness = useAuthStore((state) =>
    state.hasPermission(TRANSPORT_ORDER_PERMISSIONS.billingReadiness)
  )
  // Same query key as the order page: read from the cache, not fetched twice.
  const readinessQuery = useTransportOrderBillingReadiness(
    orderId ?? undefined,
    ready && canViewReadiness && Boolean(orderId && orderId > 0)
  )
  const missing = readinessQuery.data && !readinessQuery.data.ready
    ? readinessQuery.data.missing_requirements
    : []
  const { mutate, isPending } = useTransferShipmentStage(shipmentId ?? 0, {
    getSuccessMessage: () => t('تم تسليم الشحنة للحسابات'),
  })

  if (!shipmentId || !ready) return null

  return (
    <Can permission="shipment-stages.transfer">
      <span className="inline-flex flex-col items-start gap-0.5">
        <Button
          type="button"
          className={className ?? 'btn-primary btn-sm'}
          disabled={isPending || missing.length > 0}
          title={missing.length > 0 ? missing.map(getBillingRequirementLabel).join('، ') : undefined}
          onClick={() => mutate({ to_stage: 'closure' })}
        >
          {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
          {t('تسليم للحسابات')}
        </Button>
        {missing.length > 0 ? (
          <span className="text-[11px] text-amber-700" data-testid="handoff-missing">
            {missing.map(getBillingRequirementLabel).join('، ')}
            {missing.some(isEmptyReturnRequirement) ? (
              <>
                {' — '}
                <Link to="/transport/empty-returns" className="font-medium underline">
                  {t('صفحة الفوارغ')}
                </Link>
              </>
            ) : null}
          </span>
        ) : null}
      </span>
    </Can>
  )
}
