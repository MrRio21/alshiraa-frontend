import { useMemo, useState } from 'react'
import { Loader2, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { getErrorMessage } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { useContainers } from '@/features/shipments/hooks/useContainers'
import {
  useAttachTransportTripContainers,
  useDetachTransportTripContainer,
  useTransportTripContainers,
} from '../../hooks/useTransportTrips'
import { useTransportOrderContainerProgress } from '../../hooks/useTransportOrders'
import { TRANSPORT_TRIP_PERMISSIONS } from '../../constants/transportTrip.constants'
import { tripContainerLabel } from '../../utils/transportTrip.helpers'
import type { ShipmentContainer } from '@/features/shipments/types/shipment.type'
import { t } from '@/i18n/t'

interface TransportTripManifestSectionProps {
  orderId: number
  shipmentId?: number | null
  tripId?: number
  locked?: boolean
  lockMessage?: string
  selectedIds?: number[]
  onSelectedIdsChange?: (ids: number[]) => void
}

function containerNumber(container: ShipmentContainer): string {
  return container.container_number?.trim() || `#${container.id}`
}

export function TransportTripManifestSection({
  orderId,
  shipmentId,
  tripId,
  locked = false,
  lockMessage = t('الرحلة قيد التنفيذ — بيان الحاويات للقراءة فقط'),
  selectedIds = [],
  onSelectedIdsChange,
}: TransportTripManifestSectionProps) {
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const canListContainers = hasPermission('containers.index')
  const canViewProgress = hasPermission('transport-order-container-progress.show')
  const canViewTripContainers = hasPermission(TRANSPORT_TRIP_PERMISSIONS.containersIndex)
  const isCreateMode = tripId == null
  const [pendingId, setPendingId] = useState<number | null>(null)

  const {
    data: shipmentContainers = [],
    isLoading: isLoadingShipment,
    error: shipmentError,
  } = useContainers(shipmentId ?? 0, Boolean(shipmentId) && canListContainers)

  const {
    data: assigned = [],
    isLoading: isLoadingAssigned,
    error: assignedError,
  } = useTransportTripContainers(tripId, Boolean(tripId) && canViewTripContainers)

  const { data: progress } = useTransportOrderContainerProgress(
    orderId,
    canViewProgress && orderId > 0
  )

  const { mutate: attach, isPending: isAttaching } = useAttachTransportTripContainers()
  const { mutate: detach, isPending: isDetaching } = useDetachTransportTripContainer()

  const assignedShipmentIds = useMemo(() => {
    if (isCreateMode) return new Set(selectedIds)
    return new Set(assigned.map((row) => row.shipment_container_id))
  }, [assigned, isCreateMode, selectedIds])

  const otherTripByContainer = useMemo(() => {
    const map = new Map<number, { tripId: number; tripNumber: string }>()
    for (const row of progress?.containers ?? []) {
      if (!row.trip) continue
      if (tripId && row.trip.trip_id === tripId) continue
      map.set(row.shipment_container_id, {
        tripId: row.trip.trip_id,
        tripNumber: row.trip.trip_number,
      })
    }
    return map
  }, [progress, tripId])

  const available = useMemo(
    () =>
      shipmentContainers.filter((container) => !assignedShipmentIds.has(container.id)),
    [assignedShipmentIds, shipmentContainers]
  )

  const toggleCreateSelection = (id: number) => {
    if (!onSelectedIdsChange) return
    if (selectedIds.includes(id)) {
      onSelectedIdsChange(selectedIds.filter((value) => value !== id))
      return
    }
    // One container per trip — picking another replaces the choice.
    onSelectedIdsChange([id])
  }

  // A trip carries one container (its TRP number); others get their own trips.
  const tripIsFull = !isCreateMode && assignedShipmentIds.size > 0
  const hideAvailable = locked || tripIsFull

  const handleAttach = (shipmentContainerId: number) => {
    if (!tripId) {
      toggleCreateSelection(shipmentContainerId)
      return
    }
    setPendingId(shipmentContainerId)
    attach(
      {
        tripId,
        orderId,
        data: { shipment_container_id: shipmentContainerId },
      },
      { onSettled: () => setPendingId(null) }
    )
  }

  const handleDetach = (shipmentContainerId: number, tripContainerId?: number) => {
    if (!tripId) {
      toggleCreateSelection(shipmentContainerId)
      return
    }
    if (!tripContainerId) return
    setPendingId(shipmentContainerId)
    detach(
      { tripId, orderId, tripContainerId },
      { onSettled: () => setPendingId(null) }
    )
  }

  if (!shipmentId) {
    return (
      <div className="card p-5 text-sm text-amber-800">
        
        {t('لا يمكن اختيار الحاويات بدون شحنة مرتبطة بالأمر.')}
      </div>
    )
  }

  if (!canListContainers) {
    return (
      <div className="card p-5 text-sm text-slate-500">
        
        {t('ليست لديك صلاحية عرض حاويات الشحنة.')}
      </div>
    )
  }

  const busy = isAttaching || isDetaching

  return (
    <div className={`grid grid-cols-1 gap-4 ${hideAvailable ? '' : 'lg:grid-cols-2'}`}>
      {hideAvailable ? null : (
      <section className="card overflow-hidden">
        <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
          <h3 className="font-semibold text-slate-800">{t('الحاويات المتاحة')}</h3>
          <p className="text-xs text-slate-500">{t('رقم الحاوية هو المعرّف الأساسي')}</p>
        </div>
        <div className="divide-y divide-slate-100">
          {isLoadingShipment ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
            </div>
          ) : shipmentError ? (
            <p className="px-4 py-6 text-sm text-amber-700">
              
              {t('تعذر تحميل حاويات الشحنة —')} {getErrorMessage(shipmentError)}
            </p>
          ) : available.length === 0 ? (
            <p className="px-4 py-6 text-sm text-slate-500">{t('لا توجد حاويات متاحة لهذه الرحلة')}</p>
          ) : (
            available.map((container) => {
              const other = otherTripByContainer.get(container.id)
              const actionBusy = pendingId === container.id && busy
              return (
                <div key={container.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="font-mono text-sm font-semibold text-slate-800" dir="ltr">
                      {containerNumber(container)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {[container.container_size, container.container_type].filter(Boolean).join(' · ') ||
                        t('حاوية شحنة')}
                    </p>
                    {other && (
                      <p className="mt-1 text-xs text-amber-700">
                        
                        {t('على رحلة أخرى:')}{' '}
                        <span className="font-mono" dir="ltr">
                          {other.tripNumber}
                        </span>
                      </p>
                    )}
                  </div>
                  {locked ? null : (
                    <Can
                      permission={
                        isCreateMode
                          ? TRANSPORT_TRIP_PERMISSIONS.store
                          : TRANSPORT_TRIP_PERMISSIONS.containersStore
                      }
                    >
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={actionBusy}
                        onClick={() => handleAttach(container.id)}
                      >
                        {actionBusy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Plus className="h-4 w-4" />
                        )}
                        
                        {t('إضافة')}
                      </Button>
                    </Can>
                  )}
                </div>
              )
            })
          )}
        </div>
      </section>
      )}

      <section className="card overflow-hidden">
        <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
          <h3 className="font-semibold text-slate-800">{t('الحاويات المعيّنة لهذه الرحلة')}</h3>
          {locked && (
            <p className="mt-1 text-xs font-medium text-navy-800">{lockMessage}</p>
          )}
        </div>
        <div className="divide-y divide-slate-100">
          {isCreateMode ? (
            selectedIds.length === 0 ? (
              <p className="px-4 py-6 text-sm text-slate-500">{t('لم تُختر حاويات بعد')}</p>
            ) : (
              selectedIds.map((id) => {
                const container = shipmentContainers.find((row) => row.id === id)
                return (
                  <div key={id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <p className="font-mono text-sm font-semibold" dir="ltr">
                      {container ? containerNumber(container) : `#${id}`}
                    </p>
                    {!locked && (
                      <button
                        type="button"
                        className="rounded-md p-1.5 text-red-600 hover:bg-red-50"
                        onClick={() => handleDetach(id)}
                        title={t('إزالة')}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                )
              })
            )
          ) : isLoadingAssigned ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
            </div>
          ) : assignedError ? (
            <p className="px-4 py-6 text-sm text-amber-700">
              
              {t('تعذر تحميل حاويات الرحلة —')} {getErrorMessage(assignedError)}
            </p>
          ) : assigned.length === 0 ? (
            <p className="px-4 py-6 text-sm text-slate-500">{t('لا توجد حاويات مربوطة بهذه الرحلة')}</p>
          ) : (
            assigned.map((row) => (
              <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="font-mono text-sm font-semibold text-slate-800" dir="ltr">
                    {tripContainerLabel({
                      container_number: row.container?.container_number,
                      shipment_container_id: row.shipment_container_id,
                    })}
                  </p>
                  <p className="text-xs text-slate-500">
                    {[row.container?.container_size, row.container?.container_type]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                {locked ? null : (
                  <Can permission={TRANSPORT_TRIP_PERMISSIONS.containersDestroy}>
                    <button
                      type="button"
                      className="rounded-md p-1.5 text-red-600 hover:bg-red-50"
                      disabled={pendingId === row.shipment_container_id && busy}
                      onClick={() => handleDetach(row.shipment_container_id, row.id)}
                      title={t('فصل')}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </Can>
                )}
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  )
}
