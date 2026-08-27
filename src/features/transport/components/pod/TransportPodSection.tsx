import { useRef, useState } from 'react'
import { Loader2, Plus, Save, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import {
  getTransportPodRecordStatusLabel,
  getTransportPodRecordStatusVariant,
  TRANSPORT_POD_PERMISSIONS,
} from '../../constants/transportPod.constants'
import { getTransportTripStatusLabel } from '../../constants/transportTrip.constants'
import {
  useCreateTransportPod,
  useFinalizeTransportPod,
  useTransportPod,
  useUpdateTransportPod,
} from '../../hooks/useTransportPod'
import {
  firstValidationMessage,
  isPodDraft,
  isPodFinalized,
  isPodLocked,
} from '../../utils/transportPod.helpers'
import { tripAllowsPodDraft, tripAllowsPodFinalize } from '../../utils/transportTrip.helpers'
import type { CreateTransportPodPayload } from '../../types/transportPod.type'
import type { TransportTrip } from '../../types/transportTrip.type'
import { TransportPodAttachments } from './TransportPodAttachments'
import { TransportPodDetails } from './TransportPodDetails'
import { TransportPodForm, type TransportPodFormHandle } from './TransportPodForm'
import { PodPdfActions } from './PodPdfActions'

interface TransportPodSectionProps {
  trip: TransportTrip
  enabled?: boolean
}

function buildDraftCreatePayload(trip: TransportTrip): CreateTransportPodPayload {
  const payload: CreateTransportPodPayload = {}
  const receiverName = trip.delivery?.receiver_name?.trim()
  const receiverPhone = trip.delivery?.receiver_phone?.trim()
  if (receiverName) payload.receiver_name = receiverName
  if (receiverPhone) payload.receiver_phone = receiverPhone
  return payload
}

export function TransportPodSection({ trip, enabled = true }: TransportPodSectionProps) {
  const allowsDraft = tripAllowsPodDraft(trip.status)
  const shouldFetchPod = enabled && allowsDraft
  const {
    data: pod,
    isLoading,
    error,
    refetch,
    isFetched,
  } = useTransportPod(trip.id, shouldFetchPod)
  const podMissing = isFetched && !error && !pod

  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]> | null>(null)
  const formRef = useRef<TransportPodFormHandle>(null)
  const formId = 'trip-pod-form'

  const { mutate: createPod, isPending: isCreating } = useCreateTransportPod()
  const { mutate: updatePod, isPending: isUpdating } = useUpdateTransportPod()
  const { mutate: finalizePod, isPending: isFinalizing } = useFinalizeTransportPod()

  const applyMutationError = (err: unknown, fallback: string) => {
    const fields = getValidationErrors(err)
    setFieldErrors(fields)
    setFormError(firstValidationMessage(fields) ?? getErrorMessage(err, fallback))
  }

  if (!allowsDraft) {
    const reason =
      trip.status === 'cancelled'
        ? 'لا يمكن إنشاء إثبات تسليم لرحلة ملغاة.'
        : 'يمكن إنشاء إثبات التسليم بعد إسناد الرحلة.'
    return (
      <div className="card p-6 space-y-2">
        <h2 className="font-semibold text-slate-800">إثبات التسليم</h2>
        <p className="text-sm text-slate-500">{reason}</p>
      </div>
    )
  }

  if (shouldFetchPod && isLoading) {
    return (
      <div className="card p-6 flex items-center justify-center min-h-[160px]">
        <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
      </div>
    )
  }

  if (shouldFetchPod && error && !pod) {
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

  if (podMissing || !pod) {
    return (
      <div className="card p-6 space-y-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-semibold text-slate-800">إثبات التسليم</h2>
            <StatusBadge variant="neutral" label="لا يوجد إثبات تسليم" />
          </div>
          <p className="text-sm text-slate-500 mt-2">
            يمكن إنشاء مسودة إثبات التسليم بعد إسناد الرحلة. المسودة لا تعني أن الشحنة تم تسليمها.
          </p>
        </div>

        <Can permission={TRANSPORT_POD_PERMISSIONS.store}>
          <Button
            type="button"
            disabled={isCreating}
            onClick={() => {
              setFormError(null)
              createPod(
                {
                  tripId: trip.id,
                  orderId: trip.transport_order_id,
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
  const recordLabel = pod.status_label || getTransportPodRecordStatusLabel(pod.status)

  const handleSave = (payload: CreateTransportPodPayload) => {
    setFormError(null)
    setFieldErrors(null)
    updatePod(
      { tripId: trip.id, orderId: trip.transport_order_id, data: payload },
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
      { tripId: trip.id, orderId: trip.transport_order_id, data: payload },
      {
        onError: (err) => applyMutationError(err, 'فشل اعتماد إثبات التسليم'),
      }
    )
  }

  return (
    <div className="space-y-4">
      <div className="card overflow-hidden">
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-semibold text-slate-800">بيانات إثبات التسليم</h2>
            <span className="text-sm font-mono text-slate-600" dir="ltr">
              {pod.pod_number}
            </span>
            <StatusBadge
              variant={getTransportPodRecordStatusVariant(pod.status)}
              label={recordLabel}
            />
            {pod.pdf_ready ? (
              <StatusBadge variant="info" label="PDF جاهز" />
            ) : (
              <StatusBadge variant="neutral" label="لا يوجد PDF" />
            )}
            {locked && <StatusBadge variant="neutral" label="مقفل" />}
          </div>
        </div>

        <div className="p-6 space-y-6">
          {draft && (
            <p className="text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-md px-3 py-2">
              هذه مسودة. إنشاءها أو تعديلها لا يغيّر حالة الرحلة ولا يعني أن الشحنة تم تسليمها.
            </p>
          )}
          {finalized && !locked && (
            <p className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-100 rounded-md px-3 py-2">
              تم اعتماد إثبات التسليم. يبقى قابلاً للتعديل حتى توليد ملف PDF النهائي.
            </p>
          )}

          {locked ? (
            <TransportPodDetails pod={pod} />
          ) : (
            <>
              <Can
                permission={TRANSPORT_POD_PERMISSIONS.update}
                fallback={<TransportPodDetails pod={pod} />}
              >
                <TransportPodForm
                  ref={formRef}
                  pod={pod}
                  formId={formId}
                  disabled={!pod.editable}
                  serverError={formError}
                  serverFieldErrors={fieldErrors}
                  onSubmit={handleSave}
                />
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" form={formId} disabled={isUpdating || !pod.editable}>
                    {isUpdating ? (
                      <Loader2 className="h-4 w-4 animate-spin ml-2" />
                    ) : (
                      <Save className="h-4 w-4 ml-2" />
                    )}
                    حفظ المسودة
                  </Button>
                </div>
              </Can>
            </>
          )}

          {showFinalize && (
            <Can permission={TRANSPORT_POD_PERMISSIONS.update}>
              <div className="rounded-md border border-slate-200 p-4 space-y-3">
                <h3 className="font-medium text-slate-800 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-navy-700" />
                  اعتماد إثبات التسليم
                </h3>
                <p className="text-sm text-slate-500">
                  الاعتماد لا يغيّر حالة الرحلة. التسليم والإكمال يبقيان من تنفيذ الرحلة.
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
            <TransportPodAttachments tripId={trip.id} orderId={trip.transport_order_id} pod={pod} />
          </Can>

          <PodPdfActions pod={pod} trip={trip} orderId={trip.transport_order_id} />
        </div>
      </div>
    </div>
  )
}
