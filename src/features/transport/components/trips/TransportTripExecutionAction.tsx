import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { useTransitionTransportTrip } from '../../hooks/useTransportTrips'
import {
  getTripTransitionActionLabel,
  TRANSPORT_TRIP_PERMISSIONS,
} from '../../constants/transportTrip.constants'
import { toDatetimeLocalValue } from '../../utils/transportOrder.helpers'
import {
  canTransitionTrip,
  datetimeLocalToIso,
  isPickupPort,
  latestTripExecutionTimestamp,
  nowDatetimeLocal,
} from '../../utils/transportTrip.helpers'
import type { TransportTrip } from '../../types/transportTrip.type'

interface TransportTripExecutionActionProps {
  trip: TransportTrip
  seaContainer: boolean
}

export function TransportTripExecutionAction({
  trip,
  seaContainer,
}: TransportTripExecutionActionProps) {
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const canTransition = hasPermission(TRANSPORT_TRIP_PERMISSIONS.transition)
  const { mutate, isPending } = useTransitionTransportTrip()
  const [occurredLocal, setOccurredLocal] = useState(nowDatetimeLocal)
  const [fieldError, setFieldError] = useState<string | null>(null)

  const pickupIsPort = isPickupPort(trip)
  const gate = canTransitionTrip(trip, seaContainer)
  const previousStamp = latestTripExecutionTimestamp(trip)
  const maxOccurred = nowDatetimeLocal()
  const minCandidate = previousStamp ? toDatetimeLocalValue(previousStamp) : ''
  const minOccurred = minCandidate && minCandidate <= maxOccurred ? minCandidate : undefined
  const actionLabel = gate.next
    ? getTripTransitionActionLabel(gate.next, { pickupIsPort })
    : null

  if (trip.status === 'cancelled' || trip.status === 'completed') {
    return null
  }

  const submit = () => {
    if (!gate.next || !gate.allowed) return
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
          setFieldError(getErrorMessage(error, 'فشل تحديث حالة الرحلة'))
        },
      }
    )
  }

  return (
    <Can permission={TRANSPORT_TRIP_PERMISSIONS.transition}>
      <div className="sticky bottom-0 z-10 -mx-6 border-y border-navy-100 bg-navy-50/95 p-3 shadow-[0_-6px_16px_rgba(15,23,42,0.06)] backdrop-blur sm:static sm:mx-0 sm:rounded-lg sm:border sm:shadow-none sm:backdrop-blur-none sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-navy-800">الإجراء التالي</p>
            {actionLabel ? (
              <p className="mt-0.5 text-base font-semibold text-slate-900">{actionLabel}</p>
            ) : (
              <p className="mt-0.5 text-sm text-slate-600">
                {gate.reason ?? 'لا يوجد إجراء تنفيذ في هذه الحالة'}
              </p>
            )}
            {gate.reason && gate.next ? (
              <p className="mt-1 text-sm text-amber-800">{gate.reason}</p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <label className="space-y-1">
              <span className="block text-[11px] text-slate-500">وقت الحدث</span>
              <input
                type="datetime-local"
                className="input max-w-[210px] py-1.5 text-sm"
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
            <Button
              type="button"
              size="lg"
              className="min-w-[11rem]"
              disabled={isPending || !gate.allowed || !gate.next}
              onClick={submit}
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {actionLabel ?? 'لا إجراء'}
            </Button>
          </div>
        </div>
        {fieldError && <p className="mt-2 text-sm text-red-600">{fieldError}</p>}
      </div>
    </Can>
  )
}
