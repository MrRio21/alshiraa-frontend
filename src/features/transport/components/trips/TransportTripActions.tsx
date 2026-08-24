import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { Label } from '@/components/ui/label'
import {
  useAssignTransportTrip,
  useTransitionTransportTrip,
} from '../../hooks/useTransportTrips'
import {
  getNextTripStatus,
  getTripTransitionActionLabel,
  TRIP_ASSIGNMENT_EDITABLE_STATUSES,
  TRIP_TERMINAL_STATUSES,
} from '../../constants/transportTrip.constants'
import {
  assignTransportTripSchema,
  type AssignTransportTripFormInput,
} from '../../schemas/transportTrip.schema'
import { TransportDriverSelect } from '../shared/TransportDriverSelect'
import { TransportVehicleSelect } from '../shared/TransportVehicleSelect'
import { CancelTransportTripDialog } from './CancelTransportTripDialog'
import type { TransportTrip } from '../../types/transportTrip.type'

interface TransportTripActionsProps {
  trip: TransportTrip
}

export function TransportTripActions({ trip }: TransportTripActionsProps) {
  const [assignOpen, setAssignOpen] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const { mutate: assign, isPending: isAssigning } = useAssignTransportTrip()
  const { mutate: transition, isPending: isTransitioning } = useTransitionTransportTrip()

  const canAssign = TRIP_ASSIGNMENT_EDITABLE_STATUSES.includes(trip.status)
  const canCancel = !TRIP_TERMINAL_STATUSES.includes(trip.status)
  const nextStatus = getNextTripStatus(trip.status)

  const assignForm = useForm<AssignTransportTripFormInput>({
    resolver: zodResolver(assignTransportTripSchema),
    defaultValues: {
      driver_id: trip.driver_id ?? 0,
      vehicle_id: trip.vehicle_id ?? 0,
    },
  })

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Can permission="transport-trips.assign">
          {canAssign && (
            <Button type="button" variant="outline" onClick={() => setAssignOpen((v) => !v)}>
              تعيين سائق/مركبة
            </Button>
          )}
        </Can>
        <Can permission="transport-trips.transition">
          {nextStatus && nextStatus !== 'assigned' && (
            <Button
              type="button"
              disabled={isTransitioning}
              onClick={() => {
                if (!confirm(`${getTripTransitionActionLabel(nextStatus)}؟`)) {
                  return
                }
                transition({ id: trip.id, data: { status: nextStatus } })
              }}
            >
              {getTripTransitionActionLabel(nextStatus)}
            </Button>
          )}
        </Can>
        <Can permission="transport-trips.cancel">
          {canCancel && (
            <Button type="button" variant="outline" onClick={() => setCancelOpen(true)}>
              إلغاء الرحلة
            </Button>
          )}
        </Can>
      </div>

      {assignOpen && (
        <div className="card p-4 space-y-3 max-w-lg">
          <h3 className="font-semibold text-sm">تعيين الرحلة</h3>
          <form
            className="space-y-3"
            onSubmit={assignForm.handleSubmit((data) =>
              assign(
                { id: trip.id, data },
                { onSuccess: () => setAssignOpen(false) }
              )
            )}
          >
            <div className="space-y-2">
              <Label>السائق</Label>
              <Controller
                name="driver_id"
                control={assignForm.control}
                render={({ field }) => (
                  <TransportDriverSelect
                    value={field.value || null}
                    onChange={(id) => field.onChange(id ?? 0)}
                  />
                )}
              />
            </div>
            <div className="space-y-2">
              <Label>المركبة</Label>
              <Controller
                name="vehicle_id"
                control={assignForm.control}
                render={({ field }) => (
                  <TransportVehicleSelect
                    value={field.value || null}
                    onChange={(id) => field.onChange(id ?? 0)}
                  />
                )}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setAssignOpen(false)}>
                إلغاء
              </Button>
              <Button type="submit" disabled={isAssigning}>
                حفظ
              </Button>
            </div>
          </form>
        </div>
      )}

      <CancelTransportTripDialog trip={trip} open={cancelOpen} onOpenChange={setCancelOpen} />
    </div>
  )
}
