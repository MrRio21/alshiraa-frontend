import { useMemo } from 'react'
import axios from 'axios'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { useShipmentDeliveryDetails } from '../hooks/useClearanceWorkflow'
import { useCanViewShipmentActivity, useShipmentActivity } from '../hooks/useShipmentActivity'
import type { Shipment } from '../types/shipment.type'
import {
  useActiveTransportOrderForShipment,
  useTransportOrder,
  useTransportOrderContainerProgress,
  useTransportOrderContainers,
} from '@/features/transport/hooks/useTransportOrders'
import { useTransportTrips } from '@/features/transport/hooks/useTransportTrips'
import { useTransportPodsForOrder } from '@/features/transport/hooks/useTransportPod'
import { useTransportWorkQueueItem } from '@/features/transport/hooks/useTransportWorkQueue'
import { TRANSPORT_ORDER_PERMISSIONS } from '@/features/transport/constants/transportOrder.constants'
import { TRANSPORT_POD_PERMISSIONS } from '@/features/transport/constants/transportPod.constants'
import { isSeaContainerCargo } from '@/features/transport/utils/transportTrip.helpers'
import {
  buildFollowUpSeaUnits,
  buildFollowUpTransportRoute,
  buildFollowUpTransportSummary,
  buildFollowUpTripUnits,
  type FollowUpTransportRouteView,
  type FollowUpTransportSummaryView,
  type FollowUpTransportUnitRow,
} from '../utils/followUpTransportTracking'
import { isFollowUpTransportActivity } from '../utils/followUpTransportLabels'
import type { ShipmentActivityLog } from '../types/activity.type'

export interface FollowUpTransportTrackingResult {
  sea: boolean
  orderId: number | null
  summary: FollowUpTransportSummaryView
  units: FollowUpTransportUnitRow[]
  route: FollowUpTransportRouteView
  transportEvents: ShipmentActivityLog[]
  isLoading: boolean
  permissionGaps: string[]
  backendGaps: string[]
  canDownloadPod: boolean
  orderLookupDenied: boolean
  activityDenied: boolean
}

function isDenied(error: unknown): boolean {
  return axios.isAxiosError(error) && (error.response?.status === 403 || error.response?.status === 404)
}

export function useFollowUpTransportTracking(
  shipment: Shipment,
  enabled = true
): FollowUpTransportTrackingResult {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canListOrders = hasPermission(TRANSPORT_ORDER_PERMISSIONS.index)
  const canShowOrder = hasPermission(TRANSPORT_ORDER_PERMISSIONS.show)
  const canContainers = hasPermission('transport-order-containers.index')
  const canProgress = hasPermission('transport-order-container-progress.show')
  const canTrips = hasPermission('transport-trips.index')
  const canPod = hasPermission(TRANSPORT_POD_PERMISSIONS.show)
  const canDownloadPod = hasPermission(TRANSPORT_POD_PERMISSIONS.download)
  const canWorkQueue = hasPermission('transport-work-queue.show')
  const canActivity = useCanViewShipmentActivity()

  const ordersQuery = useActiveTransportOrderForShipment(shipment.id, enabled && canListOrders)
  const activeOrder = ordersQuery.activeOrder
  const orderId = activeOrder?.id ?? null

  const orderDetailQuery = useTransportOrder(
    orderId ?? undefined,
    enabled && canShowOrder && orderId != null
  )
  const order = orderDetailQuery.data ?? activeOrder

  const workItemQuery = useTransportWorkQueueItem(
    enabled && canWorkQueue ? shipment.id : undefined
  )

  const sea = isSeaContainerCargo(shipment, order ?? null, workItemQuery.data)

  const containersQuery = useTransportOrderContainers(
    orderId ?? undefined,
    enabled && sea && canContainers && orderId != null
  )
  const progressQuery = useTransportOrderContainerProgress(
    orderId ?? undefined,
    enabled && sea && canProgress && orderId != null
  )
  const tripsQuery = useTransportTrips(
    {
      transport_order_id: orderId ?? undefined,
      per_page: 100,
      sort_by: 'created_at',
      sort_dir: 'desc',
    },
    enabled && canTrips && orderId != null
  )
  const podsQuery = useTransportPodsForOrder(
    orderId ?? undefined,
    enabled && canPod && orderId != null
  )
  const deliveryQuery = useShipmentDeliveryDetails(shipment.id, enabled)
  const activityQuery = useShipmentActivity(shipment.id, enabled && canActivity)

  const trips = useMemo(() => getPaginatedItems(tripsQuery.data), [tripsQuery.data])
  const containers = useMemo(() => containersQuery.data ?? [], [containersQuery.data])
  const orderPods = useMemo(() => podsQuery.data ?? [], [podsQuery.data])

  const units = useMemo(() => {
    if (!orderId) return []
    if (sea) {
      if (!canContainers) return []
      return buildFollowUpSeaUnits({
        orderId,
        containers,
        progress: progressQuery.data,
        trips,
        orderPods,
      })
    }
    if (!canTrips) return []
    return buildFollowUpTripUnits({ orderId, trips, orderPods })
  }, [
    canContainers,
    canTrips,
    containers,
    orderId,
    orderPods,
    progressQuery.data,
    sea,
    trips,
  ])

  const summary = useMemo(
    () =>
      buildFollowUpTransportSummary({
        shipment,
        order: order ?? null,
        workItem: workItemQuery.data,
        trips,
        sea,
        units,
        progress: progressQuery.data,
      }),
    [order, progressQuery.data, sea, shipment, trips, units, workItemQuery.data]
  )

  const route = useMemo(
    () =>
      buildFollowUpTransportRoute(order ?? null, workItemQuery.data, deliveryQuery.data),
    [deliveryQuery.data, order, workItemQuery.data]
  )

  const transportEvents = useMemo(() => {
    const items = activityQuery.data?.pages.flatMap((page) => page.data) ?? []
    return items.filter((item) => isFollowUpTransportActivity(item.event_type))
  }, [activityQuery.data])

  const permissionGaps: string[] = []
  if (!canListOrders) permissionGaps.push('transport-orders.index')
  if (sea && orderId && !canContainers) permissionGaps.push('transport-order-containers.index')
  if (sea && orderId && !canProgress) permissionGaps.push('transport-order-container-progress.show')
  if (!sea && orderId && !canTrips) permissionGaps.push('transport-trips.index')
  if (orderId && !canPod) permissionGaps.push('transport-pod.show')
  if (!canWorkQueue) permissionGaps.push('transport-work-queue.show (موعد الخروج المتوقع)')
  if (!canActivity) permissionGaps.push('shipment-activity.index')

  const backendGaps: string[] = []
  if (
    sea &&
    orderId &&
    canContainers &&
    !containersQuery.isLoading &&
    containers.length === 0
  ) {
    backendGaps.push(
      'لا توجد حاويات مرتبطة بأمر النقل — متابعة تحتاج كل حاويات الأمر حتى غير المخططة.'
    )
  }

  const isLoading =
    (canListOrders && ordersQuery.isLoading) ||
    (orderId != null && canShowOrder && orderDetailQuery.isLoading) ||
    (sea && orderId != null && canContainers && containersQuery.isLoading) ||
    (sea && orderId != null && canProgress && progressQuery.isLoading) ||
    (orderId != null && canTrips && tripsQuery.isLoading)

  return {
    sea,
    orderId,
    summary,
    units,
    route,
    transportEvents,
    isLoading,
    permissionGaps,
    backendGaps,
    canDownloadPod,
    orderLookupDenied: Boolean(
      !canListOrders || (ordersQuery.isError && isDenied(ordersQuery.error))
    ),
    activityDenied: Boolean(
      !canActivity || (activityQuery.isError && isDenied(activityQuery.error))
    ),
  }
}
