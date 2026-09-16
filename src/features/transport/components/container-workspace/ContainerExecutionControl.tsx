import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Can } from '@/components/shared/Can'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { useTransitionTransportTrip } from '../../hooks/useTransportTrips'
import { TRANSPORT_TRIP_PERMISSIONS } from '../../constants/transportTrip.constants'
import { canTransitionTrip, datetimeLocalToIso, nowDatetimeLocal } from '../../utils/transportTrip.helpers'
import { getContainerWorkspaceActionLabel } from '../../utils/containerWorkspace.helpers'
import type { TransportPod } from '../../types/transportPod.type'
import type { TransportTrip } from '../../types/transportTrip.type'
import { t } from '@/i18n/t'

interface ContainerExecutionControlProps {
  trip: TransportTrip
  pod?: TransportPod | null
}

export function ContainerExecutionControl({ trip, pod }: ContainerExecutionControlProps) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canTransition = hasPermission(TRANSPORT_TRIP_PERMISSIONS.transition)
  const { mutate, isPending } = useTransitionTransportTrip()
  const [fieldError, setFieldError] = useState<string | null>(null)
  const gate = canTransitionTrip(trip, true, { pod })
  const actionLabel = getContainerWorkspaceActionLabel(trip.status, trip.destination_type)

  if (trip.status === 'completed' || trip.status === 'cancelled' || !gate.next) {
    return null
  }

  if (!canTransition) {
    return gate.reason ? (
      <p className="max-w-full text-[11px] leading-4 text-slate-500 sm:max-w-[16rem]">{gate.reason}</p>
    ) : null
  }

  const submit = () => {
    if (!gate.next || !gate.allowed) return
    setFieldError(null)
    mutate(
      {
        id: trip.id,
        data: {
          status: gate.next,
          occurred_at: datetimeLocalToIso(nowDatetimeLocal()),
        },
      },
      {
        onError: (error) => {
          const fields = getValidationErrors(error)
          const firstField = fields ? Object.values(fields).flat()[0] : undefined
          const message = firstField ?? getErrorMessage(error, t('فشل تحديث حالة النقل'))
          setFieldError(message)
          toast.error(message)
        },
      }
    )
  }

  return (
    <div className="space-y-1">
      <Can permission={TRANSPORT_TRIP_PERMISSIONS.transition}>
        <button
          type="button"
          className="btn-primary btn-sm w-full min-w-0 lg:w-auto lg:min-w-[9.5rem]"
          disabled={isPending || !gate.allowed}
          onClick={submit}
          data-testid="container-primary-action"
        >
          {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {actionLabel ?? t('لا إجراء')}
        </button>
      </Can>
      {gate.reason ? <p className="max-w-full text-[11px] leading-4 text-amber-800 sm:max-w-[16rem]">{gate.reason}</p> : null}
      {fieldError ? <p className="text-[11px] text-red-600">{fieldError}</p> : null}
    </div>
  )
}
