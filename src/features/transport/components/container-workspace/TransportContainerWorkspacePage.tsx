import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { useShipment } from '@/features/shipments/hooks/useShipments'
import {
  useTransportOrder,
  useTransportOrderBillingReadiness,
  useTransportOrderContainerProgress,
  useTransportOrderContainers,
} from '../../hooks/useTransportOrders'
import { useTransportTrips } from '../../hooks/useTransportTrips'
import { useTransportPodsForOrder } from '../../hooks/useTransportPod'
import { useTransportWorkQueueItem } from '../../hooks/useTransportWorkQueue'
import { TRANSPORT_ORDER_CONTAINER_PERMISSIONS, TRANSPORT_ORDER_PERMISSIONS } from '../../constants/transportOrder.constants'
import { TRANSPORT_POD_PERMISSIONS } from '../../constants/transportPod.constants'
import { isSeaContainerCargo } from '../../utils/transportTrip.helpers'
import {
  buildContainerWorkspaceRows,
  buildWorkspaceTrip,
  findOrderWorkspacePod,
  type ContainerWorkspaceRow,
} from '../../utils/containerWorkspace.helpers'
import { ContainerWorkspaceHeader } from './ContainerWorkspaceHeader'
import { ClientAttachmentsSection } from '@/features/clients/components/ClientAttachmentsSection'
import { ContainerProgressSummaryBar } from './ContainerProgressSummaryBar'
import { ContainerOperationalRow } from './ContainerOperationalRow'
import { ContainerAssignDialog } from './ContainerAssignDialog'
import { ContainerPodDialog } from './ContainerPodDialog'
import { EditContainerPlanningDialog } from './EditContainerPlanningDialog'
import { EditContainerPriceDialog } from './EditContainerPriceDialog'
import { t } from '@/i18n/t'
import type { TransportOrderContainer } from '../../types/transportOrder.type'

type AssignTarget = {
  shipmentContainerId: number
  containerNumber: string | null
  tripId?: number
} | null

type PodTarget = {
  shipmentContainerId: number
  containerNumber: string | null
  tripId: number
} | null

export function TransportContainerWorkspacePage() {
  const { orderId: orderIdParam } = useParams()
  const orderId = orderIdParam ? Number.parseInt(orderIdParam, 10) : 0
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canShowShipment = hasPermission('shipments.show')
  const canViewContainers = hasPermission('transport-order-containers.index')
  const canViewProgress = hasPermission(TRANSPORT_ORDER_CONTAINER_PERMISSIONS.progressShow)
  const canViewTrips = hasPermission('transport-trips.index')
  const canViewPod = hasPermission(TRANSPORT_POD_PERMISSIONS.show)
  const canViewBilling = hasPermission(TRANSPORT_ORDER_PERMISSIONS.billingReadiness)
  const canUpdateContainers = hasPermission(TRANSPORT_ORDER_CONTAINER_PERMISSIONS.update)
  const canShowWorkItem = hasPermission('transport-work-queue.show')

  const [assignTarget, setAssignTarget] = useState<AssignTarget>(null)
  const [podTarget, setPodTarget] = useState<PodTarget>(null)
  const [planningContainer, setPlanningContainer] = useState<TransportOrderContainer | null>(null)
  const [priceContainer, setPriceContainer] = useState<TransportOrderContainer | null>(null)

  const orderQuery = useTransportOrder(orderId)
  const order = orderQuery.data
  const { data: shipment } = useShipment(
    canShowShipment ? order?.shipment_id ?? undefined : undefined
  )
  const workItemQuery = useTransportWorkQueueItem(
    canShowWorkItem ? order?.shipment_id ?? undefined : undefined
  )
  const containersQuery = useTransportOrderContainers(orderId, canViewContainers && orderId > 0)
  const progressQuery = useTransportOrderContainerProgress(
    orderId,
    canViewProgress && orderId > 0
  )
  const tripsQuery = useTransportTrips(
    { transport_order_id: orderId, per_page: 100, sort_by: 'created_at', sort_dir: 'desc' },
    canViewTrips && orderId > 0
  )
  const billingQuery = useTransportOrderBillingReadiness(orderId, canViewBilling && orderId > 0)

  const containers = useMemo(() => containersQuery.data ?? [], [containersQuery.data])
  const trips = useMemo(() => getPaginatedItems(tripsQuery.data), [tripsQuery.data])
  const rows = useMemo(
    () => buildContainerWorkspaceRows(containers, progressQuery.data, trips),
    [containers, progressQuery.data, trips]
  )
  const { data: orderPods = [] } = useTransportPodsForOrder(orderId, canViewPod && orderId > 0)

  const seaContainer = isSeaContainerCargo(shipment, order ?? null, workItemQuery.data)
  const cargoKnown = Boolean(
    shipment?.shipment_mode ||
      order?.shipment?.shipment_mode ||
      workItemQuery.data?.shipment_mode
  )
  const transactionNumber =
    order?.shipment?.transaction_number?.trim() ||
    shipment?.transaction_number?.trim() ||
    workItemQuery.data?.transaction_number?.trim() ||
    null
  const blNumber =
    order?.shipment?.bl_number?.trim() ||
    shipment?.bl_number?.trim() ||
    workItemQuery.data?.bl_number?.trim() ||
    null
  const bayanNumber =
    shipment?.bayan_number?.trim() || workItemQuery.data?.bayan_number?.trim() || null

  const assignRow = assignTarget
    ? rows.find((row) => row.shipment_container_id === assignTarget.shipmentContainerId)
    : null
  const assignTrip = assignRow?.trip
    ? buildWorkspaceTrip(orderId, assignRow.trip, assignRow.listTrip)
    : null
  const podRow = podTarget
    ? rows.find((row) => row.shipment_container_id === podTarget.shipmentContainerId)
    : null
  const podTrip = podRow?.trip ? buildWorkspaceTrip(orderId, podRow.trip, podRow.listTrip) : null

  if (orderQuery.isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (orderQuery.isError || !order) {
    return <div className="p-8 text-center text-slate-500">{t('أمر النقل غير موجود')}</div>
  }

  if (!seaContainer && cargoKnown) {
    return (
      <div className="mx-auto max-w-3xl space-y-3 p-6">
        <h1 className="text-lg font-bold text-slate-800">{t('تشغيل الشحنة')}</h1>
        <p className="text-sm text-slate-600">
          
          {t('تشغيل الحاويات مخصص لشحنات البحر بالحاويات فقط.')}
        </p>
        <Link to={`/transport/orders/${order.id}`} className="text-sm font-medium text-navy-700 hover:underline">
          
          {t('العودة إلى تفاصيل أمر النقل')}
        </Link>
      </div>
    )
  }

  if (!canViewContainers) {
    return (
      <div className="p-8 text-center text-sm text-slate-500">
        
        {t('ليست لديك صلاحية عرض حاويات أمر النقل.')}
      </div>
    )
  }

  const integrityEmpty = !containersQuery.isLoading && containers.length === 0

  return (
    <div className="space-y-4 animate-slide-up">
      <ContainerWorkspaceHeader
        order={order}
        transactionNumber={transactionNumber}
        blNumber={blNumber}
        bayanNumber={bayanNumber}
        containerCount={containers.length}
        expectedDepartureAt={workItemQuery.data?.expected_departure_at}
        shipmentStage={
          shipment?.current_stage ??
          order.shipment?.current_stage ??
          workItemQuery.data?.current_stage
        }
        containerReturnDate={shipment?.container_return_date ?? null}
      />

      <ClientAttachmentsSection
        clientId={shipment?.client_id ?? order.client_id}
        shipmentId={order.shipment_id ?? shipment?.id ?? undefined}
        compact
        initialAttachments={shipment?.client?.attachments}
      />

      {containersQuery.isLoading ? (
        <div className="flex h-40 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
        </div>
      ) : containersQuery.isError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {t('تعذر تحميل حاويات أمر النقل —')} {getErrorMessage(containersQuery.error)}
        </div>
      ) : integrityEmpty ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <p className="font-semibold">{t('لا توجد حاويات فعلية مرتبطة بأمر النقل')}</p>
          <p className="mt-1 text-amber-900">{t('راجع بيانات حاويات الشحنة قبل بدء التشغيل')}</p>
        </div>
      ) : (
        <section className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-navy-100 bg-white px-4 py-3">
            <ContainerProgressSummaryBar
              total={containers.length}
              summary={progressQuery.data?.summary}
            />
            {progressQuery.isError && (
              <p className="text-xs text-amber-700">{t('تعذر تحميل تقدم الحاويات')}</p>
            )}
          </div>
          <div className="space-y-2">
            {rows.map((row: ContainerWorkspaceRow) => (
              <ContainerOperationalRow
                key={row.id}
                orderId={order.id}
                orderStatus={order.status}
                row={row}
                pod={findOrderWorkspacePod(orderPods, row.shipment_container_id)}
                currencyCode={order.currency_code}
                canUpdateContainer={canUpdateContainers}
                onAssign={() =>
                  setAssignTarget({
                    shipmentContainerId: row.shipment_container_id,
                    containerNumber: row.container_number,
                    tripId: row.trip?.trip_id,
                  })
                }
                onOpenPod={() => {
                  if (!row.trip) return
                  setPodTarget({
                    shipmentContainerId: row.shipment_container_id,
                    containerNumber: row.container_number,
                    tripId: row.trip.trip_id,
                  })
                }}
                onEditPlanning={() => setPlanningContainer(row.container)}
                onEditPrice={() => setPriceContainer(row.container)}
              />
            ))}
          </div>
        </section>
      )}

      {canViewBilling && billingQuery.data && (
        <p
          className={cn(
            'inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium',
            billingQuery.data.ready
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-amber-100 text-amber-900'
          )}
        >
          {t('جاهزية الفوترة:')} {billingQuery.data.ready ? t('جاهز') : t('غير جاهز')}
        </p>
      )}

      {assignTarget && (
        <ContainerAssignDialog
          key={assignTarget.shipmentContainerId}
          open={Boolean(assignTarget)}
          onOpenChange={(open) => {
            if (!open) setAssignTarget(null)
          }}
          orderId={order.id}
          shipmentContainerId={assignTarget.shipmentContainerId}
          containerNumber={assignTarget.containerNumber}
          trip={assignTrip}
        />
      )}

      {planningContainer && (
        <EditContainerPlanningDialog
          key={`planning-${planningContainer.id}`}
          open={Boolean(planningContainer)}
          onOpenChange={(open) => {
            if (!open) setPlanningContainer(null)
          }}
          order={order}
          container={planningContainer}
        />
      )}

      {priceContainer && (
        <EditContainerPriceDialog
          key={`price-${priceContainer.id}`}
          open={Boolean(priceContainer)}
          onOpenChange={(open) => {
            if (!open) setPriceContainer(null)
          }}
          orderId={order.id}
          container={priceContainer}
          currencyCode={order.currency_code}
        />
      )}

      {podTarget && podTrip && (
        <ContainerPodDialog
          key={`${podTarget.tripId}-${podTarget.shipmentContainerId}`}
          open={Boolean(podTarget)}
          onOpenChange={(open) => {
            if (!open) setPodTarget(null)
          }}
          trip={podTrip}
          shipmentContainerId={podTarget.shipmentContainerId}
          containerNumber={podTarget.containerNumber}
        />
      )}
    </div>
  )
}
