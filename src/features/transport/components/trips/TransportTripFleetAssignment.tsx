import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { Label } from '@/components/ui/label'
import { useAuthStore } from '@/store/authStore'
import { getErrorMessage } from '@/lib/axios'
import { useAssignTransportTrip } from '../../hooks/useTransportTrips'
import { useTransportDriverAvailability } from '../../hooks/useTransportDrivers'
import {
  useTransportVehicle,
  useTransportVehicleAvailability,
} from '../../hooks/useTransportVehicles'
import { TransportDriverSelect } from '../shared/TransportDriverSelect'
import { TransportVehicleSelect } from '../shared/TransportVehicleSelect'
import { TransportAvailabilityWarning } from './TransportAvailabilityWarning'
import { TRANSPORT_TRIP_PERMISSIONS } from '../../constants/transportTrip.constants'
import {
  extractAssignmentFormError,
  formatDriverLabel,
  formatVehicleLabel,
  isTripAssignmentEditable,
} from '../../utils/transportTrip.helpers'
import type { TransportTrip } from '../../types/transportTrip.type'
import type { TransportVehicle } from '../../types/transportVehicle.types'

interface TransportTripFleetAssignmentProps {
  trip?: TransportTrip
  driverId: number | null
  vehicleId: number | null
  onDriverChange: (id: number | null) => void
  onVehicleChange: (id: number | null) => void
  /** When true, parent owns submit (create form). */
  standalone?: boolean
  disabled?: boolean
}

export function TransportTripFleetAssignment({
  trip,
  driverId,
  vehicleId,
  onDriverChange,
  onVehicleChange,
  standalone = false,
  disabled = false,
}: TransportTripFleetAssignmentProps) {
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const canAssign = hasPermission(TRANSPORT_TRIP_PERMISSIONS.assign)
  const canViewDriverAvailability = hasPermission('transport-drivers.availability')
  const canViewVehicleAvailability = hasPermission('transport-vehicles.availability')
  const editable = !trip || isTripAssignmentEditable(trip.status)
  const locked = disabled || !editable

  const [driverTouched, setDriverTouched] = useState(Boolean(trip?.driver_id || driverId))
  const [formError, setFormError] = useState<string | null>(null)
  const { mutate: assign, isPending } = useAssignTransportTrip()
  const { data: selectedVehicle } = useTransportVehicle(
    vehicleId && vehicleId > 0 ? vehicleId : undefined
  )

  const suggestedDriverId = selectedVehicle?.default_driver_id ?? null
  const effectiveDriverId =
    driverTouched || suggestedDriverId == null ? driverId : suggestedDriverId

  const { data: driverAvailability } = useTransportDriverAvailability(
    effectiveDriverId ?? undefined,
    Boolean(effectiveDriverId) && canViewDriverAvailability
  )
  const { data: vehicleAvailability } = useTransportVehicleAvailability(
    vehicleId ?? undefined,
    Boolean(vehicleId) && canViewVehicleAvailability
  )

  const handleDriverChange = (id: number | null) => {
    setDriverTouched(true)
    onDriverChange(id)
  }

  const handleVehicleChange = (id: number | null, vehicle?: TransportVehicle | null) => {
    const nextSuggested = vehicle?.default_driver_id ?? null
    onVehicleChange(id)
    if (driverTouched) return
    if (nextSuggested != null) {
      onDriverChange(nextSuggested)
    }
  }

  const handleSave = () => {
    if (!trip || !canAssign) return
    setFormError(null)
    assign(
      {
        id: trip.id,
        data: {
          driver_id: effectiveDriverId,
          vehicle_id: vehicleId,
        },
      },
      {
        onError: (error) => {
          setFormError(extractAssignmentFormError(error) ?? getErrorMessage(error, 'فشل التعيين'))
        },
      }
    )
  }

  const suggestedDefault =
    Boolean(suggestedDriverId) && effectiveDriverId === suggestedDriverId && !driverTouched

  return (
    <section className="card p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-slate-800">السائق والمركبة</h2>
          <p className="text-xs text-slate-500">يمكن التعيين أو التغيير أثناء التخطيط</p>
        </div>
        {trip && (
          <p className="text-xs text-slate-400">
            {trip.is_assigned || (trip.driver_id && trip.vehicle_id) ? 'معيّنة' : 'غير مكتملة'}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label>المركبة</Label>
          <TransportVehicleSelect
            value={vehicleId}
            onChange={handleVehicleChange}
            disabled={locked || (!standalone && !canAssign)}
          />
          {vehicleAvailability?.vehicle && (
            <p className="text-xs text-slate-500" dir="ltr">
              {formatVehicleLabel({
                vehicle_code: vehicleAvailability.vehicle.vehicle_code,
                plate_number: vehicleAvailability.vehicle.plate_number,
              })}
              {vehicleAvailability.status === 'available' ? ' · متاحة' : ''}
              {vehicleAvailability.active_trips_count > 0
                ? ` · رحلات نشطة: ${vehicleAvailability.active_trips_count}`
                : ''}
            </p>
          )}
          <TransportAvailabilityWarning
            kind="vehicle"
            availability={vehicleAvailability}
            excludeTripId={trip?.id}
          />
        </div>

        <div className="space-y-2">
          <Label>السائق</Label>
          <TransportDriverSelect
            value={effectiveDriverId}
            onChange={handleDriverChange}
            disabled={locked || (!standalone && !canAssign)}
          />
          {suggestedDefault && (
            <p className="text-xs text-slate-500">
              السائق الافتراضي للمركبة — يمكن تغييره لهذه الرحلة فقط.
            </p>
          )}
          {driverAvailability?.driver && (
            <p className="text-xs text-slate-500">
              {formatDriverLabel({
                driver_code: driverAvailability.driver.driver_code,
                name: driverAvailability.driver.name,
                phone: driverAvailability.driver.phone,
              })}
            </p>
          )}
          <TransportAvailabilityWarning
            kind="driver"
            availability={driverAvailability}
            excludeTripId={trip?.id}
          />
        </div>
      </div>

      {formError && <p className="text-sm text-red-600">{formError}</p>}

      {!standalone && trip && editable && (
        <Can permission={TRANSPORT_TRIP_PERMISSIONS.assign}>
          <div className="flex justify-end">
            <Button type="button" onClick={handleSave} disabled={isPending || locked}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
              حفظ التعيين
            </Button>
          </div>
        </Can>
      )}

      {trip && !editable && (
        <p className="text-xs text-slate-500">التعيين مقفل بعد بدء التنفيذ.</p>
      )}
    </section>
  )
}
