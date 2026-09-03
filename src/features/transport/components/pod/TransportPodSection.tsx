import { useRef, useState } from 'react'
import { Loader2, Plus, Save, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { useAuthStore } from '@/store/authStore'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import {
  getTransportPodRecordStatusLabel,
  getTransportPodRecordStatusVariant,
  TRANSPORT_POD_PERMISSIONS,
} from '../../constants/transportPod.constants'
import { getTransportTripStatusLabel, TRANSPORT_TRIP_PERMISSIONS } from '../../constants/transportTrip.constants'
import { useTransportTripContainers } from '../../hooks/useTransportTrips'
import {
  useCreateTransportPod,
  useFinalizeTransportPod,
  useTransportPod,
  useTransportPods,
  useUpdateTransportPod,
} from '../../hooks/useTransportPod'
import {
  firstValidationMessage,
  findPodForContainer,
  historicalTripLevelPods,
  isPodDraft,
  isPodFinalized,
  isPodLocked,
} from '../../utils/transportPod.helpers'
import { tripAllowsPodFinalize } from '../../utils/transportTrip.helpers'
import type { CreateTransportPodPayload, TransportPod } from '../../types/transportPod.type'
import type { TransportTrip } from '../../types/transportTrip.type'
import type { TransportTripContainer } from '../../types/transportTripContainer.type'
import { TransportPodAttachments } from './TransportPodAttachments'
import { TransportPodDetails } from './TransportPodDetails'
import { TransportPodForm, type TransportPodFormHandle } from './TransportPodForm'
import { PodPdfActions } from './PodPdfActions'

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

function tripOrderNumber(trip: TransportTrip): string | null {
  return trip.transport_order?.order_number?.trim() || null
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

function FactCell({
  label,
  value,
  dir,
}: {
  label: string
  value: string
  dir?: 'ltr' | 'rtl'
}) {
  return (
    <div className="min-w-0 px-3 py-2.5">
      <p className="text-[11px] font-medium leading-none text-slate-500">{label}</p>
      <p
        className={`mt-1.5 truncate text-sm font-semibold text-slate-900 ${dir === 'ltr' ? 'font-mono' : ''}`}
        dir={dir}
        title={value}
      >
        {value}
      </p>
    </div>
  )
}

function PodContextFacts({ trip }: { trip: TransportTrip }) {
  const facts = [
    { label: 'رقم الرحلة', value: trip.trip_number || '—', dir: 'ltr' as const },
    { label: 'أمر النقل', value: tripOrderNumber(trip) || String(trip.transport_order_id || '—'), dir: 'ltr' as const },
    { label: 'رقم المعاملة', value: tripTransactionNumber(trip) || '—', dir: 'ltr' as const },
    { label: 'العميل', value: tripClientName(trip) || '—' },
  ]

  return (
    <div className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 sm:grid-cols-2 lg:grid-cols-4">
      {facts.map((fact) => (
        <div key={fact.label} className="min-w-0 bg-white">
          <FactCell label={fact.label} value={fact.value} dir={fact.dir} />
        </div>
      ))}
    </div>
  )
}

export function TransportPodSection({
  trip,
  seaContainer = false,
  enabled = true,
}: TransportPodSectionProps) {
  if (trip.status === 'cancelled') {
    return (
      <div className="card p-6 space-y-2">
        <h2 className="font-semibold text-slate-800">إثبات التسليم</h2>
        <p className="text-sm text-slate-500">لا يمكن إنشاء إثبات تسليم لرحلة ملغاة.</p>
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
  const containersQuery = useTransportTripContainers(
    trip.id,
    enabled && canViewContainers
  )
  const podsQuery = useTransportPods(trip.id, enabled)
  const pods = podsQuery.data ?? []
  const containers = resolveSeaContainers(containersQuery.data, trip, pods)
  const historical = historicalTripLevelPods(pods, true)
  const isLoading = (containersQuery.isLoading && canViewContainers && !containersQuery.error) || podsQuery.isLoading
  const error = podsQuery.error

  if (isLoading) {
    return (
      <div className="card p-6 flex items-center justify-center min-h-[160px]">
        <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="card p-6 space-y-2">
        <h2 className="font-semibold text-slate-800">إثبات التسليم</h2>
        <p className="text-sm text-red-500">تعذر تحميل إثباتات التسليم</p>
        <p className="text-xs text-slate-500">{getErrorMessage(error)}</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            void podsQuery.refetch()
            if (canViewContainers) void containersQuery.refetch()
          }}
        >
          إعادة المحاولة
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="card space-y-3 p-4">
        <div>
          <h2 className="font-semibold text-slate-800">إثبات التسليم حسب الحاوية</h2>
          <p className="mt-1 text-sm text-slate-500">
            لكل حاوية في هذه الرحلة إثبات تسليم مستقل. لا يتم دمج الحاويات في إثبات واحد.
          </p>
        </div>
        <PodContextFacts trip={trip} />
      </div>

      {containers.length === 0 ? (
        <div className="card p-6 text-sm text-slate-500">
          لا توجد حاويات مرفقة بهذه الرحلة بعد. يمكن إنشاء إثبات تسليم لكل حاوية بعد إرفاقها.
        </div>
      ) : (
        containers.map((container) => (
          <ContainerPodCard
            key={container.shipment_container_id}
            trip={trip}
            container={container}
            pod={findPodForContainer(pods, container.shipment_container_id)}
          />
        ))
      )}

      {historical.map((pod) => (
        <div key={pod.id} className="card overflow-hidden">
          <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-semibold text-slate-800">إثبات تسليم تاريخي على مستوى الرحلة</h2>
              <StatusBadge variant="neutral" label="بدون حاوية" />
              <span className="text-sm font-mono text-slate-600" dir="ltr">
                {pod.pod_number}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              سجل سابق بـ shipment_container_id فارغ. العمل الحالي للبحر يتم على إثبات كل حاوية.
            </p>
          </div>
          <div className="p-6">
            <TransportPodDetails pod={pod} />
          </div>
        </div>
      ))}
    </div>
  )
}

function ContainerPodCard({
  trip,
  container,
  pod,
}: {
  trip: TransportTrip
  container: SeaPodContainer
  pod: TransportPod | null
}) {
  const containerLabel =
    container.container_number?.trim() || `#${container.shipment_container_id}`
  const sizeType = [container.container_size, container.container_type].filter(Boolean).join(' · ')

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-slate-500">الحاوية</p>
          <h2
            className="mt-1 truncate font-mono text-base font-semibold text-slate-900"
            dir="ltr"
            title={containerLabel}
          >
            {containerLabel}
          </h2>
          {sizeType ? <p className="mt-0.5 text-xs text-slate-500">{sizeType}</p> : null}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {pod ? (
            <>
              <StatusBadge
                variant={getTransportPodRecordStatusVariant(pod.status)}
                label={pod.status_label || getTransportPodRecordStatusLabel(pod.status)}
              />
              {pod.pdf_ready ? (
                <StatusBadge variant="info" label="PDF جاهز" />
              ) : (
                <StatusBadge variant="neutral" label="لا يوجد PDF" />
              )}
            </>
          ) : (
            <StatusBadge variant="neutral" label="لا يوجد إثبات تسليم" />
          )}
        </div>
      </div>
      <div className="p-4">
        <TransportPodWorkspace
          trip={trip}
          pod={pod}
          shipmentContainerId={container.shipment_container_id}
          formId={`trip-${trip.id}-pod-${container.shipment_container_id}`}
          showContainerDetails
        />
      </div>
    </div>
  )
}

function TripLevelPodWorkspace({ trip, enabled }: { trip: TransportTrip; enabled: boolean }) {
  const {
    data: pod,
    isLoading,
    error,
    refetch,
    isFetched,
  } = useTransportPod(trip.id, enabled)
  const podMissing = isFetched && !error && !pod

  if (isLoading) {
    return (
      <div className="card p-6 flex items-center justify-center min-h-[160px]">
        <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
      </div>
    )
  }

  if (error && !pod) {
    return (
      <div className="card p-6 space-y-2">
        <h2 className="font-semibold text-slate-800">إثبات التسليم</h2>
        <p className="text-sm text-red-500">تعذر تحميل إثبات التسليم</p>
        <p className="text-xs text-slate-500">{getErrorMessage(error)}</p>
        <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
          إعادة المحاولة
        </Button>
      </div>
    )
  }

  return (
    <div className="card overflow-hidden">
      <div className="space-y-3 border-b border-slate-100 bg-slate-50 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="font-semibold text-slate-800">إثبات التسليم</h2>
            {pod?.pod_number ? (
              <span className="truncate font-mono text-sm text-slate-600" dir="ltr">
                {pod.pod_number}
              </span>
            ) : null}
          </div>
          {pod ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge
                variant={getTransportPodRecordStatusVariant(pod.status)}
                label={pod.status_label || getTransportPodRecordStatusLabel(pod.status)}
              />
              {pod.pdf_ready ? (
                <StatusBadge variant="info" label="PDF جاهز" />
              ) : (
                <StatusBadge variant="neutral" label="لا يوجد PDF" />
              )}
            </div>
          ) : (
            <StatusBadge variant="neutral" label="لا يوجد إثبات تسليم" />
          )}
        </div>
        <PodContextFacts trip={trip} />
      </div>
      <div className="p-4">
        <TransportPodWorkspace
          trip={trip}
          pod={podMissing ? null : pod ?? null}
          formId={`trip-${trip.id}-pod`}
        />
      </div>
    </div>
  )
}

export function TransportPodWorkspace({
  trip,
  pod,
  shipmentContainerId,
  formId,
  showContainerDetails = false,
}: {
  trip: TransportTrip
  pod: TransportPod | null
  shipmentContainerId?: number | null
  formId: string
  showContainerDetails?: boolean
}) {
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]> | null>(null)
  const formRef = useRef<TransportPodFormHandle>(null)
  const { mutate: createPod, isPending: isCreating } = useCreateTransportPod()
  const { mutate: updatePod, isPending: isUpdating } = useUpdateTransportPod()
  const { mutate: finalizePod, isPending: isFinalizing } = useFinalizeTransportPod()

  const applyMutationError = (err: unknown, fallback: string) => {
    const fields = getValidationErrors(err)
    setFieldErrors(fields)
    setFormError(firstValidationMessage(fields) ?? getErrorMessage(err, fallback))
  }

  if (!pod) {
    return (
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xl text-sm leading-6 text-slate-500">
            يمكن إنشاء مسودة إثبات التسليم لهذه {shipmentContainerId != null ? 'الحاوية' : 'الرحلة'}.
            المسودة لا تعني أن الشحنة تم تسليمها.
          </p>
          <Can permission={TRANSPORT_POD_PERMISSIONS.store}>
            <Button
              type="button"
              className="shrink-0"
              disabled={isCreating}
              onClick={() => {
                setFormError(null)
                createPod(
                  {
                    tripId: trip.id,
                    orderId: trip.transport_order_id,
                    shipmentContainerId,
                    data: buildDraftCreatePayload(trip),
                  },
                  {
                    onError: (err) => applyMutationError(err, 'فشل إنشاء إثبات التسليم'),
                  }
                )
              }}
            >
              {isCreating ? (
                <Loader2 className="h-4 w-4 animate-spin ml-2" />
              ) : (
                <Plus className="h-4 w-4 ml-2" />
              )}
              إنشاء إثبات تسليم
            </Button>
          </Can>
        </div>
        {formError && (
          <p className="text-sm text-red-600 bg-red-50 rounded-md px-3 py-2">{formError}</p>
        )}
      </div>
    )
  }

  const locked = isPodLocked(pod)
  const draft = isPodDraft(pod)
  const finalized = isPodFinalized(pod)
  const tripReadyForFinalize = tripAllowsPodFinalize(trip.status)
  const showFinalize = draft
  const finalizeDisabled = !tripReadyForFinalize
  const finalizeDisabledReason = finalizeDisabled
    ? `لا يمكن اعتماد إثبات التسليم قبل تسليم الرحلة أو إكمالها. حالة الرحلة الحالية: ${
        trip.status_label || getTransportTripStatusLabel(trip.status)
      }.`
    : null

  const handleSave = (payload: CreateTransportPodPayload) => {
    setFormError(null)
    setFieldErrors(null)
    updatePod(
      {
        tripId: trip.id,
        orderId: trip.transport_order_id,
        shipmentContainerId,
        data: payload,
      },
      {
        onError: (err) => applyMutationError(err, 'فشل تحديث إثبات التسليم'),
      }
    )
  }

  const handleFinalize = () => {
    if (finalizeDisabled) return
    setFormError(null)
    setFieldErrors(null)
    const payload = formRef.current?.getPayload() ?? {}
    finalizePod(
      {
        tripId: trip.id,
        orderId: trip.transport_order_id,
        shipmentContainerId,
        data: payload,
      },
      {
        onError: (err) => applyMutationError(err, 'فشل اعتماد إثبات التسليم'),
      }
    )
  }

  return (
    <div className="space-y-6">
      {draft && (
        <p className="text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-md px-3 py-2">
          هذه مسودة. حفظ البيانات لا يغيّر حالة الرحلة ولا يعني أن الشحنة تم تسليمها.
        </p>
      )}
      {finalized && (
        <p className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-100 rounded-md px-3 py-2">
          تم اعتماد إثبات التسليم للفوترة. يبقى قابلاً للتعديل، وتوليد PDF لا يقفله.
        </p>
      )}

      <Can
        permission={TRANSPORT_POD_PERMISSIONS.update}
        fallback={<TransportPodDetails pod={pod} showContainer={showContainerDetails} />}
      >
        {locked ? (
          <TransportPodDetails pod={pod} showContainer={showContainerDetails} />
        ) : (
          <>
            <TransportPodForm
              ref={formRef}
              pod={pod}
              formId={formId}
              disabled={false}
              serverError={formError}
              serverFieldErrors={fieldErrors}
              onSubmit={handleSave}
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" form={formId} disabled={isUpdating}>
                {isUpdating ? (
                  <Loader2 className="h-4 w-4 animate-spin ml-2" />
                ) : (
                  <Save className="h-4 w-4 ml-2" />
                )}
                حفظ البيانات
              </Button>
            </div>
          </>
        )}
      </Can>

      {showFinalize && (
        <Can permission={TRANSPORT_POD_PERMISSIONS.update}>
          <div className="rounded-md border border-slate-200 p-4 space-y-3">
            <h3 className="font-medium text-slate-800 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-navy-700" />
              اعتماد إثبات التسليم
            </h3>
            <p className="text-sm text-slate-500">
              الاعتماد يعني اكتمال توثيق التسليم لجاهزية الفوترة. لا يعني أن السجل لن يمكن تعديله
              لاحقاً.
            </p>
            {finalizeDisabledReason && (
              <p className="text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-md px-3 py-2">
                {finalizeDisabledReason}
              </p>
            )}
            <Button
              type="button"
              disabled={finalizeDisabled || isFinalizing || locked}
              onClick={handleFinalize}
            >
              {isFinalizing ? (
                <Loader2 className="h-4 w-4 animate-spin ml-2" />
              ) : (
                <ShieldCheck className="h-4 w-4 ml-2" />
              )}
              اعتماد إثبات التسليم
            </Button>
          </div>
        </Can>
      )}

      <Can permission={TRANSPORT_POD_PERMISSIONS.show}>
        <TransportPodAttachments
          tripId={trip.id}
          orderId={trip.transport_order_id}
          shipmentContainerId={shipmentContainerId}
          pod={pod}
        />
      </Can>

      <PodPdfActions
        pod={pod}
        trip={trip}
        orderId={trip.transport_order_id}
        shipmentContainerId={shipmentContainerId}
      />
    </div>
  )
}
