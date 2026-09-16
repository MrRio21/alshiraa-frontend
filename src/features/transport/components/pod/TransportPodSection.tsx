import { useMemo, useState } from 'react'
import { CheckCircle2, ChevronDown, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { useAuthStore } from '@/store/authStore'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import {
  getPodDeliveryStatusLabel,
  TRANSPORT_POD_PERMISSIONS,
} from '../../constants/transportPod.constants'
import {
  getTransportTripStatusLabel,
  getTransportTripStatusVariant,
  TRANSPORT_TRIP_PERMISSIONS,
} from '../../constants/transportTrip.constants'
import { useTransportTripContainers } from '../../hooks/useTransportTrips'
import {
  useCreateTransportPod,
  useFinalizeTransportPod,
  useTransportPod,
  useTransportPods,
} from '../../hooks/useTransportPod'
import {
  findPodForContainer,
  firstValidationMessage,
  hasSignedPod,
  historicalTripLevelPods,
  isPodDraft,
  isPodFinalized,
  isPodLocked,
  type PodFormPrefillContext,
} from '../../utils/transportPod.helpers'
import { formatTransportDateTime } from '../../utils/transportOrder.helpers'
import { tripAllowsPodFinalize } from '../../utils/transportTrip.helpers'
import { isYardDestination } from '../../utils/transportMovement.helpers'
import type { CreateTransportPodPayload, TransportPod } from '../../types/transportPod.type'
import type { TransportTrip } from '../../types/transportTrip.type'
import type { TransportTripContainer } from '../../types/transportTripContainer.type'
import { TransportPodAttachments } from './TransportPodAttachments'
import { TransportPodForm } from './TransportPodForm'
import { PodPrintableSection } from './PodPrintableSection'
import { PodSignedSection } from './PodSignedSection'
import { PodReceiverSidebar } from './PodReceiverSidebar'
import { t } from '@/i18n/t'

interface TransportPodSectionProps {
  trip: TransportTrip
  seaContainer?: boolean
  enabled?: boolean
}

interface SeaPodContainer {
  shipment_container_id: number
  container_number?: string | null
  container_size?: string | null
  container_type?: string | null
}

function buildDraftCreatePayload(trip: TransportTrip): CreateTransportPodPayload {
  const payload: CreateTransportPodPayload = {}
  const receiverName = trip.delivery?.receiver_name?.trim()
  const receiverPhone = trip.delivery?.receiver_phone?.trim()
  if (receiverName) payload.receiver_name = receiverName
  if (receiverPhone) payload.receiver_phone = receiverPhone
  if (trip.delivered_at) payload.delivered_at = trip.delivered_at
  payload.delivery_status = 'delivered'
  return payload
}

function tripClientName(trip: TransportTrip): string | null {
  return (
    trip.transport_order?.client?.name_ar?.trim() ||
    trip.transport_order?.client?.name?.trim() ||
    null
  )
}

function tripTransactionNumber(trip: TransportTrip): string | null {
  return (
    trip.transport_order?.shipment?.transaction_number?.trim() ||
    trip.transport_order?.shipment?.shipment_number?.trim() ||
    null
  )
}

function tripBlNumber(trip: TransportTrip): string | null {
  return trip.transport_order?.shipment?.bl_number?.trim() || null
}

function buildPrefill(trip: TransportTrip): PodFormPrefillContext {
  return {
    tripDeliveredAt: trip.delivered_at,
    orderReceiverName: trip.delivery?.receiver_name,
    orderReceiverPhone: trip.delivery?.receiver_phone,
    deliveryReceiverName: trip.delivery?.receiver_name,
    deliveryReceiverPhone: trip.delivery?.receiver_phone,
  }
}

function resolveSeaContainers(
  tripContainers: TransportTripContainer[] | undefined,
  trip: TransportTrip,
  pods: TransportPod[]
): SeaPodContainer[] {
  const map = new Map<number, SeaPodContainer>()
  const fromTrip = tripContainers?.length
    ? tripContainers.map((row) => ({
        shipment_container_id: row.shipment_container_id,
        container_number: row.container?.container_number,
        container_size: row.container?.container_size,
        container_type: row.container?.container_type,
      }))
    : (trip.containers ?? []).map((row) => ({
        shipment_container_id: row.id,
        container_number: row.container_number,
        container_size: row.container_size,
        container_type: row.container_type,
      }))

  for (const row of fromTrip) {
    map.set(row.shipment_container_id, row)
  }
  for (const pod of pods) {
    if (pod.shipment_container_id == null || map.has(pod.shipment_container_id)) continue
    map.set(pod.shipment_container_id, {
      shipment_container_id: pod.shipment_container_id,
      container_number: pod.container?.container_number,
      container_size: pod.container?.container_size,
      container_type: pod.container?.container_type,
    })
  }
  return [...map.values()]
}

function PodIdentityHeader({
  trip,
  containerLabel,
}: {
  trip: TransportTrip
  containerLabel?: string | null
}) {
  const txn = tripTransactionNumber(trip)
  const bl = tripBlNumber(trip)
  const client = tripClientName(trip)
  const statusLabel = trip.status_label || getTransportTripStatusLabel(trip.status)

  return (
    <div className="flex flex-wrap items-start justify-between gap-2 px-4 py-3">
      <div className="min-w-0 space-y-0.5">
        {containerLabel ? (
          <h2 className="break-all text-[15px] font-semibold text-slate-900">
            
            {t('الحاوية')}{' '}
            <span className="font-mono tracking-wide" dir="ltr">
              {containerLabel}
            </span>
          </h2>
        ) : (
          <h2 className="text-[15px] font-semibold text-slate-900">{t('إثبات التسليم')}</h2>
        )}
        {(txn || bl || client) && (
          <p className="break-all text-[13px] text-slate-500 sm:truncate">
            {txn ? (
              <span dir="ltr" className="font-mono [unicode-bidi:isolate]">
                {txn}
              </span>
            ) : null}
            {bl ? (
              <>
                {txn ? ' · ' : null}
                B/L{' '}
                <span dir="ltr" className="font-mono [unicode-bidi:isolate]">
                  {bl}
                </span>
              </>
            ) : null}
            {client ? (
              <>
                {txn || bl ? ' · ' : null}
                {client}
              </>
            ) : null}
          </p>
        )}
        <p className="font-mono text-[11px] text-slate-400" dir="ltr">
          {trip.trip_number}
        </p>
      </div>
      <StatusBadge variant={getTransportTripStatusVariant(trip.status)} label={statusLabel} />
    </div>
  )
}

function LegacyExtras({
  tripId,
  orderId,
  shipmentContainerId,
  pod,
}: {
  tripId: number
  orderId: number
  shipmentContainerId?: number | null
  pod: TransportPod
}) {
  const [open, setOpen] = useState(false)

  return (
    <div className="border-t border-slate-100">
      <button
        type="button"
        className="flex h-12 w-full items-center justify-between px-4 text-sm text-slate-500 hover:text-slate-700"
        onClick={() => setOpen((value) => !value)}
      >
        <span>{t('خيارات إضافية')}</span>
        <ChevronDown className={`h-4 w-4 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="border-t border-slate-100 px-4 pb-3 pt-2">
          <Can permission={TRANSPORT_POD_PERMISSIONS.show}>
            <TransportPodAttachments
              tripId={tripId}
              orderId={orderId}
              shipmentContainerId={shipmentContainerId}
              pod={pod}
            />
          </Can>
        </div>
      )}
    </div>
  )
}

function FinalizedBody({
  pod,
  trip,
  orderId,
  shipmentContainerId,
}: {
  pod: TransportPod
  trip: TransportTrip
  orderId: number
  shipmentContainerId?: number | null
}) {
  const summaryLine = [
    pod.receiver_name || null,
    pod.delivered_at ? formatTransportDateTime(pod.delivered_at) : null,
    getPodDeliveryStatusLabel(pod.delivery_status, pod.delivery_status_label),
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <>
      <div className="border-t border-slate-100 px-4 py-3">
        <div className="flex items-center gap-2 text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <p className="text-sm font-semibold">{t('تم إثبات التسليم')}</p>
        </div>
        {summaryLine ? <p className="mt-1.5 text-sm text-slate-700">{summaryLine}</p> : null}
        <p className="mt-1 text-xs text-slate-500">
          
          {t('النسخة الموقعة:')} {hasSignedPod(pod) ? t('مرفوعة') : t('غير مرفوعة')}
        </p>
      </div>
      <div className="border-t border-slate-100">
        <PodPrintableSection
          pod={pod}
          orderId={orderId}
          tripId={trip.id}
          shipmentContainerId={shipmentContainerId}
          minimal
        />
      </div>
      {hasSignedPod(pod) && (
        <div className="border-t border-slate-100">
          <PodSignedSection
            pod={pod}
            tripId={trip.id}
            orderId={orderId}
            shipmentContainerId={shipmentContainerId}
            viewOnlyWhenPresent
          />
        </div>
      )}
      <LegacyExtras
        tripId={trip.id}
        orderId={orderId}
        shipmentContainerId={shipmentContainerId}
        pod={pod}
      />
    </>
  )
}

export function TransportPodSection({
  trip,
  seaContainer = false,
  enabled = true,
}: TransportPodSectionProps) {
  if (trip.status === 'cancelled') {
    return (
      <div className="rounded-md border border-slate-200 bg-white px-4 py-3">
        <p className="text-sm font-semibold text-slate-800">{t('إثبات التسليم')}</p>
        <p className="mt-1 text-sm text-slate-500">{t('لا يمكن إثبات التسليم لرحلة ملغاة.')}</p>
      </div>
    )
  }

  if (isYardDestination(trip)) {
    return (
      <div className="rounded-md border border-slate-200 bg-white px-4 py-3" data-testid="yard-pod-hidden">
        <p className="text-sm font-semibold text-slate-800">{t('حركة ساحة')}</p>
        <p className="mt-1 text-sm text-slate-500">
          {t('هذه حركة ساحة وليست تسليماً للعميل.')}
        </p>
      </div>
    )
  }

  if (seaContainer) {
    return <SeaContainerPodList trip={trip} enabled={enabled} />
  }

  return <TripLevelPodWorkspace trip={trip} enabled={enabled} />
}

function SeaContainerPodList({ trip, enabled }: { trip: TransportTrip; enabled: boolean }) {
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const canViewContainers = hasPermission(TRANSPORT_TRIP_PERMISSIONS.containersIndex)
  const containersQuery = useTransportTripContainers(trip.id, enabled && canViewContainers)
  const podsQuery = useTransportPods(trip.id, enabled)
  const pods = podsQuery.data ?? []
  const containers = resolveSeaContainers(containersQuery.data, trip, pods)
  const historical = historicalTripLevelPods(pods, true)
  const isLoading =
    (containersQuery.isLoading && canViewContainers && !containersQuery.error) || podsQuery.isLoading
  const error = podsQuery.error

  if (isLoading) {
    return (
      <div className="flex h-24 items-center justify-center rounded-md border border-slate-200 bg-white">
        <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-md border border-slate-200 bg-white px-4 py-3">
        <p className="text-sm text-red-600">{t('تعذر تحميل إثباتات التسليم')}</p>
        <p className="mt-1 text-xs text-slate-500">{getErrorMessage(error)}</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-2"
          onClick={() => {
            void podsQuery.refetch()
            if (canViewContainers) void containersQuery.refetch()
          }}
        >
          
          {t('إعادة المحاولة')}
        </Button>
      </div>
    )
  }

  if (containers.length === 0) {
    return (
      <div className="rounded-md border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">
        
        {t('لا توجد حاويات مرفقة بهذه الرحلة بعد.')}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {containers.map((container) => (
        <TransportPodWorkspace
          key={container.shipment_container_id}
          trip={trip}
          pod={findPodForContainer(pods, container.shipment_container_id)}
          shipmentContainerId={container.shipment_container_id}
          formId={`trip-${trip.id}-pod-${container.shipment_container_id}`}
          containerLabel={
            container.container_number?.trim() || `#${container.shipment_container_id}`
          }
        />
      ))}
      {historical.map((pod) => (
        <p key={pod.id} className="px-1 text-xs text-slate-400">
          
          {t('سجل تاريخي بدون حاوية —')}{' '}
          <span className="font-mono" dir="ltr">
            {pod.pod_number}
          </span>
        </p>
      ))}
    </div>
  )
}

function TripLevelPodWorkspace({ trip, enabled }: { trip: TransportTrip; enabled: boolean }) {
  const { data: pod, isLoading, error, refetch, isFetched } = useTransportPod(trip.id, enabled)
  const podMissing = isFetched && !error && !pod

  if (isLoading) {
    return (
      <div className="flex h-24 items-center justify-center rounded-md border border-slate-200 bg-white">
        <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
      </div>
    )
  }

  if (error && !pod) {
    return (
      <div className="rounded-md border border-slate-200 bg-white px-4 py-3">
        <p className="text-sm text-red-600">{t('تعذر تحميل إثبات التسليم')}</p>
        <p className="mt-1 text-xs text-slate-500">{getErrorMessage(error)}</p>
        <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => refetch()}>
          
          {t('إعادة المحاولة')}
        </Button>
      </div>
    )
  }

  return (
    <TransportPodWorkspace
      trip={trip}
      pod={podMissing ? null : pod ?? null}
      formId={`trip-${trip.id}-pod`}
    />
  )
}

export function TransportPodWorkspace({
  trip,
  pod,
  shipmentContainerId,
  formId,
  containerLabel,
}: {
  trip: TransportTrip
  pod: TransportPod | null
  shipmentContainerId?: number | null
  formId: string
  containerLabel?: string | null
  showContainerDetails?: boolean
}) {
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]> | null>(null)
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const { mutate: createPod, isPending: isCreating } = useCreateTransportPod()
  const { mutate: finalizePod, isPending: isFinalizing } = useFinalizeTransportPod()
  const orderId = trip.transport_order_id
  const prefill = useMemo(() => buildPrefill(trip), [trip])
  const tripReadyForFinalize = tripAllowsPodFinalize(trip.status)
  const statusLabel = trip.status_label || getTransportTripStatusLabel(trip.status)
  const canUpdatePod = hasPermission(TRANSPORT_POD_PERMISSIONS.update)

  const applyMutationError = (err: unknown, fallback: string) => {
    const fields = getValidationErrors(err)
    setFieldErrors(fields)
    setFormError(firstValidationMessage(fields) ?? getErrorMessage(err, fallback))
  }

  if (!pod) {
    return (
      <div className="overflow-hidden rounded-md border border-slate-200 bg-white">
        <PodIdentityHeader trip={trip} containerLabel={containerLabel} />
        <div className="border-t border-slate-100 lg:grid lg:grid-cols-[minmax(0,1fr)_13.5rem]">
          <div className="px-4 py-3">
            <p className="text-sm text-slate-500">
              
              {t('قالب إثبات التسليم غير متوفر بعد. يمكن تجهيزه عند الحاجة.')}
            </p>
            <Can permission={TRANSPORT_POD_PERMISSIONS.store}>
              <Button
                type="button"
                size="sm"
                className="mt-2"
                disabled={isCreating}
                onClick={() => {
                  setFormError(null)
                  createPod(
                    {
                      tripId: trip.id,
                      orderId,
                      shipmentContainerId,
                      data: buildDraftCreatePayload(trip),
                    },
                    {
                      onError: (err) => applyMutationError(err, t('فشل إنشاء إثبات التسليم')),
                    }
                  )
                }}
              >
                {isCreating ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : null}
                
                {t('تجهيز إثبات التسليم')}
              </Button>
            </Can>
            {formError && <p className="mt-2 text-sm text-red-600">{formError}</p>}
          </div>
          <PodReceiverSidebar trip={trip} pod={null} />
        </div>
      </div>
    )
  }

  const locked = isPodLocked(pod)
  const draft = isPodDraft(pod)
  const finalized = isPodFinalized(pod)
  const canEditReceiver = tripReadyForFinalize && !locked && draft && canUpdatePod

  if (finalized) {
    return (
      <div className="overflow-hidden rounded-md border border-slate-200 bg-white">
        <PodIdentityHeader trip={trip} containerLabel={containerLabel} />
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_13.5rem]">
          <div className="min-w-0">
            <FinalizedBody
              pod={pod}
              trip={trip}
              orderId={orderId}
              shipmentContainerId={shipmentContainerId}
            />
          </div>
          <PodReceiverSidebar trip={trip} pod={pod} />
        </div>
      </div>
    )
  }

  const handleFinalize = (payload: CreateTransportPodPayload) => {
    if (!tripReadyForFinalize || locked) return
    setFormError(null)
    setFieldErrors(null)
    finalizePod(
      {
        tripId: trip.id,
        orderId,
        shipmentContainerId,
        data: payload,
      },
      {
        onError: (err) => applyMutationError(err, t('فشل إثبات التسليم')),
      }
    )
  }

  return (
    <div className="overflow-hidden rounded-md border border-slate-200 bg-white">
      <PodIdentityHeader trip={trip} containerLabel={containerLabel} />

      {canEditReceiver ? (
        <TransportPodForm
          pod={pod}
          formId={formId}
          prefill={prefill}
          serverError={formError}
          serverFieldErrors={fieldErrors}
          onSubmit={handleFinalize}
        >
          {(deliveryFields) => (
            <div className="border-t border-slate-100 lg:grid lg:grid-cols-[minmax(0,1fr)_13.5rem]">
              <div className="min-w-0">
                <PodPrintableSection
                  pod={pod}
                  orderId={orderId}
                  tripId={trip.id}
                  shipmentContainerId={shipmentContainerId}
                />

                <div className="border-t border-slate-100 px-4 py-3">
                  <h3 className="text-sm font-semibold text-slate-900">{t('إثبات التسليم')}</h3>
                  <div className="mt-2.5 space-y-3">
                    <Can
                      permission={TRANSPORT_POD_PERMISSIONS.update}
                      fallback={
                        <p className="text-sm text-slate-500">{t('ليست لديك صلاحية إثبات التسليم.')}</p>
                      }
                    >
                      {deliveryFields}
                    </Can>
                    <Can permission={TRANSPORT_POD_PERMISSIONS.update}>
                      <div className="flex justify-end">
                        <Button type="submit" className="w-full sm:w-auto" disabled={isFinalizing}>
                          {isFinalizing ? (
                            <Loader2 className="ms-2 h-4 w-4 animate-spin" />
                          ) : null}
                          
                          {t('إثبات التسليم')}
                        </Button>
                      </div>
                    </Can>
                  </div>
                </div>

                <div className="border-t border-slate-100">
                  <PodSignedSection
                    pod={pod}
                    tripId={trip.id}
                    orderId={orderId}
                    shipmentContainerId={shipmentContainerId}
                  />
                </div>

                <LegacyExtras
                  tripId={trip.id}
                  orderId={orderId}
                  shipmentContainerId={shipmentContainerId}
                  pod={pod}
                />
              </div>
              <PodReceiverSidebar trip={trip} pod={pod} editable formId={formId} />
            </div>
          )}
        </TransportPodForm>
      ) : (
        <div className="border-t border-slate-100 lg:grid lg:grid-cols-[minmax(0,1fr)_13.5rem]">
          <div className="min-w-0">
            <PodPrintableSection
              pod={pod}
              orderId={orderId}
              tripId={trip.id}
              shipmentContainerId={shipmentContainerId}
            />

            <div className="border-t border-slate-100 px-4 py-3">
              <h3 className="text-sm font-semibold text-slate-900">{t('إثبات التسليم')}</h3>
              {!tripReadyForFinalize ? (
                <div className="mt-1.5 space-y-1">
                  <p className="text-sm text-slate-600">
                    
                    {t('سيصبح إثبات التسليم متاحًا بعد تسجيل &quot;تم التسليم&quot;.')}
                  </p>
                  <p className="text-xs text-slate-400">{t('الحالة الحالية:')} {statusLabel}</p>
                </div>
              ) : (
                <p className="mt-1.5 text-sm text-slate-500">{t('هذا السجل غير قابل للتعديل حالياً.')}</p>
              )}
            </div>

            <div className="border-t border-slate-100">
              <PodSignedSection
                pod={pod}
                tripId={trip.id}
                orderId={orderId}
                shipmentContainerId={shipmentContainerId}
              />
            </div>

            <LegacyExtras
              tripId={trip.id}
              orderId={orderId}
              shipmentContainerId={shipmentContainerId}
              pod={pod}
            />
          </div>
          <PodReceiverSidebar trip={trip} pod={pod} />
        </div>
      )}
    </div>
  )
}
