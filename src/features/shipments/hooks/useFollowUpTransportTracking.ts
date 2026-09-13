import { useMemo } from 'react'
import { useCanViewShipmentActivity, useShipmentActivity } from '../hooks/useShipmentActivity'
import type { Shipment } from '../types/shipment.type'
import { isTransportNotRequired } from '../utils/shipmentTransportRequirement'
import { useAuthStore } from '@/store/authStore'
import { useTransportPodsForOrder } from '@/features/transport/hooks/useTransportPod'
import { TRANSPORT_POD_PERMISSIONS } from '@/features/transport/constants/transportPod.constants'
import { hasSignedPod } from '@/features/transport/utils/transportPod.helpers'
import {
  buildFollowUpSummaryFromShipment,
  buildFollowUpUnitsFromShipmentSummary,
  type FollowUpTransportSummaryView,
  type FollowUpTransportUnitRow,
} from '../utils/followUpTransportTracking'
import {
  followUpPodLabel,
  followUpPodState,
  isFollowUpTransportActivity,
} from '../utils/followUpTransportLabels'
import type { ShipmentActivityLog } from '../types/activity.type'
import type { TransportPod } from '@/features/transport/types/transportPod.type'
import { t } from '@/i18n/t'

export interface FollowUpTransportTrackingResult {
  sea: boolean
  orderId: number | null
  summary: FollowUpTransportSummaryView
  units: FollowUpTransportUnitRow[]
  transportEvents: ShipmentActivityLog[]
  isLoading: boolean
  permissionGaps: string[]
  backendGaps: string[]
  canDownloadPod: boolean
  orderLookupDenied: boolean
  activityDenied: boolean
}

/**
 * Follow-up transport tracking uses shipment.transport_summary from GET /shipments/{id}.
 * That payload is built for Customer Service so tracking works without Transport module permissions.
 * POD files are optionally enriched when transport-pod.show is granted.
 */
export function useFollowUpTransportTracking(
  shipment: Shipment,
  enabled = true
): FollowUpTransportTrackingResult {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canPod = hasPermission(TRANSPORT_POD_PERMISSIONS.show)
  const canDownloadPod = hasPermission(TRANSPORT_POD_PERMISSIONS.download)
  const canActivity = useCanViewShipmentActivity()

  const shipmentSummary = shipment.transport_summary
  const sea =
    shipmentSummary?.sea_container === true ||
    (shipment.shipment_mode === 'sea' && shipment.cargo_form === 'container')
  const orderId = shipmentSummary?.order?.id ?? null

  const podsQuery = useTransportPodsForOrder(
    orderId ?? undefined,
    enabled && canPod && orderId != null
  )
  const activityQuery = useShipmentActivity(shipment.id, enabled && canActivity)

  const baseUnits = useMemo(
    () => buildFollowUpUnitsFromShipmentSummary(shipment, shipmentSummary),
    [shipment, shipmentSummary]
  )

  const orderPods = useMemo(() => podsQuery.data ?? [], [podsQuery.data])

  const units = useMemo(() => {
    if (orderPods.length === 0) return baseUnits
    return baseUnits.map((unit) => {
      const pod =
        (unit.shipmentContainerId != null
          ? orderPods.find((row) => row.shipment_container_id === unit.shipmentContainerId)
          : null) ??
        (unit.tripId != null
          ? orderPods.find((row) => row.transport_trip_id === unit.tripId)
          : null) ??
        null
      if (!pod) return unit
      return enrichUnitWithPod(unit, pod)
    })
  }, [baseUnits, orderPods])

  const summary = useMemo(
    () => buildFollowUpSummaryFromShipment({ shipment, units }),
    [shipment, units]
  )

  const transportEvents = useMemo(() => {
    const items = activityQuery.data?.pages.flatMap((page) => page.data) ?? []
    return items.filter((item) => isFollowUpTransportActivity(item.event_type))
  }, [activityQuery.data])

  const backendGaps: string[] = []
  if (
    enabled &&
    !isTransportNotRequired(shipment) &&
    sea &&
    !shipmentSummary?.order &&
    units.length === 0 &&
    !(shipment.containers && shipment.containers.length > 0)
  ) {
    backendGaps.push(t('لا توجد بيانات نقل مرتبطة بهذه الشحنة بعد.'))
  }

  return {
    sea,
    orderId,
    summary,
    units,
    transportEvents,
    isLoading: false,
    permissionGaps: [],
    backendGaps,
    canDownloadPod,
    orderLookupDenied: false,
    activityDenied: Boolean(!canActivity || activityQuery.isError),
  }
}

function enrichUnitWithPod(
  unit: FollowUpTransportUnitRow,
  pod: TransportPod
): FollowUpTransportUnitRow {
  const podState = followUpPodState(pod, null, null)
  return {
    ...unit,
    pod,
    podLabel: followUpPodLabel(podState),
    hasSignedEvidence: hasSignedPod(pod),
  }
}
