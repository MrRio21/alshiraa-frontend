import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { useTransportPod, useTransportPods } from '../../hooks/useTransportPod'
import { useTransitionTransportTrip } from '../../hooks/useTransportTrips'
import {
  getExecutableNextStatus,
  getTransportTripStatusLabel,
  getTripTransitionActionLabel,
  getTripTransitionHint,
  TRANSPORT_TRIP_PERMISSIONS,
} from '../../constants/transportTrip.constants'
import { toDatetimeLocalValue } from '../../utils/transportOrder.helpers'
import {
  canTransitionTrip,
  datetimeLocalToIso,
  hasFinalizedDeliveryProof,
  hasSeaTripDeliveryProof,
  isPickupPort,
  latestTripExecutionTimestamp,
  nowDatetimeLocal,
} from '../../utils/transportTrip.helpers'
import { isYardDestination } from '../../utils/transportMovement.helpers'
import { TransportTripStatusBadge } from './TransportTripStatusBadge'
import type { TransportTrip } from '../../types/transportTrip.type'
import { HandShipmentToAccountsButton } from '@/features/shipments/components/workflow/HandShipmentToAccountsButton'
import { t } from '@/i18n/t'

interface TransportTripExecutionActionProps {
  trip: TransportTrip
  seaContainer: boolean
  shipmentId?: number
  shipmentStage?: string | null
  orderStatus?: string | null
}

export function TransportTripExecutionAction({
  trip,
  seaContainer,
  shipmentId,
  shipmentStage,
  orderStatus,
}: TransportTripExecutionActionProps) {
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const canTransition = hasPermission(TRANSPORT_TRIP_PERMISSIONS.transition)
  const { mutate, isPending } = useTransitionTransportTrip()
  const [occurredLocal, setOccurredLocal] = useState(nowDatetimeLocal)
  const [fieldError, setFieldError] = useState<string | null>(null)

  const nextStatus = getExecutableNextStatus(trip.status, trip.destination_type)
  const needsProofCheck =
    nextStatus === 'completed' && trip.pod_required !== false && !isYardDestination(trip)
  const seaPodsQuery = useTransportPods(trip.id, needsProofCheck && seaContainer)
  const generalPodQuery = useTransportPod(trip.id, needsProofCheck && !seaContainer)

  const deliveryProofReady = !needsProofCheck
    ? true
    : seaContainer
      ? hasSeaTripDeliveryProof(trip, seaPodsQuery.data)
      : hasFinalizedDeliveryProof(trip, generalPodQuery.isFetched ? generalPodQuery.data ?? null : undefined)

  const proofLoading =
    needsProofCheck &&
    (seaContainer ? seaPodsQuery.isLoading : generalPodQuery.isLoading)

  const pickupIsPort = isPickupPort(trip)
  const gate = canTransitionTrip(trip, seaContainer, { deliveryProofReady })
  const previousStamp = latestTripExecutionTimestamp(trip)
  const maxOccurred = nowDatetimeLocal()
  const minCandidate = previousStamp ? toDatetimeLocalValue(previousStamp) : ''
  const minOccurred = minCandidate && minCandidate <= maxOccurred ? minCandidate : undefined
  const actionLabel = gate.next
    ? getTripTransitionActionLabel(gate.next, { destinationType: trip.destination_type })
    : null
  const nextStatusLabel = gate.next
    ? getTransportTripStatusLabel(gate.next, { pickupIsPort })
    : null
  const hint = gate.next
    ? getTripTransitionHint(gate.next, { destinationType: trip.destination_type })
    : null
  const statusLabel = trip.status_label || getTransportTripStatusLabel(trip.status, { pickupIsPort })

  const submit = () => {
    if (!gate.next || !gate.allowed || proofLoading) return
    setFieldError(null)
    const occurredAt = datetimeLocalToIso(occurredLocal)
    mutate(
      {
        id: trip.id,
        data: {
          status: gate.next,
          ...(occurredAt ? { occurred_at: occurredAt } : {}),
        },
      },
      {
        onError: (error) => {
          const fields = getValidationErrors(error)
          const occurredMessage = fields?.occurred_at?.[0]
          if (occurredMessage) {
            setFieldError(occurredMessage)
            toast.error(occurredMessage)
            return
          }
          const firstField = fields ? Object.values(fields).flat()[0] : undefined
          if (firstField) {
            setFieldError(firstField)
            toast.error(firstField)
            return
          }
          setFieldError(getErrorMessage(error, t('فشل تحديث حالة الرحلة')))
        },
      }
    )
  }

  const terminal =
    trip.status === 'cancelled' ? (
      <p className="text-sm text-red-800">{t('هذه الرحلة ملغاة ولا يمكن متابعة تنفيذها.')}</p>
    )     : trip.status === 'completed' ? (
      <div className="space-y-2">
        <p className="text-sm text-emerald-800">
          {isYardDestination(trip)
            ? t('اكتملت حركة الساحة — الحاوية في الساحة وليست تسليماً للعميل.')
            : t('اكتملت هذه الرحلة — لا يوجد إجراء تنفيذ.')}
        </p>
        {shipmentId ? (
          <HandShipmentToAccountsButton
            shipmentId={shipmentId}
            currentStage={shipmentStage}
            orderStatus={orderStatus}
          />
        ) : null}
      </div>
    ) : null

  return (
    <section className="rounded-lg border border-navy-200 bg-navy-50/70 px-3 py-2.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-navy-800">{t('الإجراء التالي')}</p>
          {terminal ? (
            <div className="mt-1">{terminal}</div>
          ) : nextStatusLabel ? (
            <>
              <p className="mt-0.5 text-base font-semibold leading-6 text-slate-900">{nextStatusLabel}</p>
              {hint ? <p className="mt-0.5 text-xs leading-5 text-slate-600">{hint}</p> : null}
              {gate.reason ? <p className="mt-1 text-xs text-amber-800">{gate.reason}</p> : null}
            </>
          ) : (
            <p className="mt-0.5 text-sm text-slate-600">
              {gate.reason ?? t('لا يوجد إجراء تنفيذ في هذه الحالة')}
            </p>
          )}
        </div>
        <TransportTripStatusBadge status={trip.status} label={statusLabel} />
      </div>

      {!terminal && (
        <div className="mt-2.5 flex flex-wrap items-end gap-2">
          <label className="w-full min-w-0 space-y-1 sm:w-auto">
            <span className="block text-[11px] text-slate-500">{t('وقت الحدث')}</span>
            <input
              type="datetime-local"
              className="input w-full max-w-full py-1.5 text-sm sm:max-w-[210px]"
              dir="ltr"
              value={occurredLocal}
              min={minOccurred}
              max={maxOccurred}
              disabled={isPending || !canTransition}
              onChange={(event) => {
                setOccurredLocal(event.target.value)
                setFieldError(null)
              }}
            />
          </label>
          <Can permission={TRANSPORT_TRIP_PERMISSIONS.transition}>
            <Button
              type="button"
              className="w-full min-w-0 sm:w-auto sm:min-w-[11rem]"
              disabled={isPending || !gate.allowed || !gate.next || proofLoading}
              onClick={submit}
            >
              {(isPending || proofLoading) && <Loader2 className="h-4 w-4 animate-spin" />}
              {actionLabel ?? t('لا إجراء')}
            </Button>
          </Can>
        </div>
      )}
      {fieldError && <p className="mt-2 text-sm text-red-600">{fieldError}</p>}
    </section>
  )
}
