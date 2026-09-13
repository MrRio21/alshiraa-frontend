import { useEffect, useMemo, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { Label } from '@/components/ui/label'
import { useAuthStore } from '@/store/authStore'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAssignTransportTrip } from '../../hooks/useTransportTrips'
import { useTransportDriverAvailability } from '../../hooks/useTransportDrivers'
import {
  useTransportVehicle,
  useTransportVehicleAvailability,
  useTransportVehicles,
} from '../../hooks/useTransportVehicles'
import { TransportDriverSelect } from '../shared/TransportDriverSelect'
import { TransportVehicleSelect } from '../shared/TransportVehicleSelect'
import { TransportAvailabilityWarning } from './TransportAvailabilityWarning'
import { TRANSPORT_TRIP_PERMISSIONS } from '../../constants/transportTrip.constants'
import {
  extractAssignmentFormError,
  findSuggestedVehicleForDriver,
  formatVehicleLabel,
  isTripAssignmentEditable,
} from '../../utils/transportTrip.helpers'
import type { TransportTrip } from '../../types/transportTrip.type'
import type { TransportVehicle } from '../../types/transportVehicle.types'
import { t } from '@/i18n/t'

interface TransportTripFleetAssignmentProps {
  trip?: TransportTrip
  driverId: number | null
  vehicleId: number | null
  onDriverChange: (id: number | null) => void
  onVehicleChange: (id: number | null) => void
  /** When true, parent owns submit (create form). */
  standalone?: boolean
  disabled?: boolean
  dense?: boolean
}

export function TransportTripFleetAssignment({
  trip,
  driverId,
  vehicleId,
  onDriverChange,
  onVehicleChange,
  standalone = false,
  disabled = false,
  dense = false,
}: TransportTripFleetAssignmentProps) {
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const canAssign = hasPermission(TRANSPORT_TRIP_PERMISSIONS.assign)
  const canViewDriverAvailability = hasPermission('transport-drivers.availability')
  const canViewVehicleAvailability = hasPermission('transport-vehicles.availability')
  const editable = !trip || isTripAssignmentEditable(trip.status)
  const locked = disabled || !editable

  const [vehicleTouched, setVehicleTouched] = useState(Boolean(trip?.vehicle_id || vehicleId))
  const [formError, setFormError] = useState<string | null>(null)
  const { mutate: assign, isPending } = useAssignTransportTrip()
  const { data: vehiclesPage, isLoading: isVehiclesLoading } = useTransportVehicles({
    per_page: 100,
    page: 1,
    status: 'active',
  })
  const vehicles = useMemo(() => getPaginatedItems(vehiclesPage), [vehiclesPage])
  const { data: selectedVehicle } = useTransportVehicle(
    vehicleId && vehicleId > 0 ? vehicleId : undefined
  )

  const suggestedVehicle = useMemo(
    () => findSuggestedVehicleForDriver(vehicles, driverId),
    [vehicles, driverId]
  )

  useEffect(() => {
    if (!standalone || vehicleTouched || isVehiclesLoading) return
    const nextId = suggestedVehicle?.id ?? null
    if (nextId === vehicleId) return
    if (!driverId && vehicleId == null) return
    if (!driverId) {
      onVehicleChange(null)
      return
    }
    onVehicleChange(nextId)
  }, [
    driverId,
    isVehiclesLoading,
    onVehicleChange,
    standalone,
    suggestedVehicle,
    vehicleId,
    vehicleTouched,
  ])

  const { data: driverAvailability } = useTransportDriverAvailability(
    driverId ?? undefined,
    Boolean(driverId) && canViewDriverAvailability
  )
  const { data: vehicleAvailability } = useTransportVehicleAvailability(
    vehicleId ?? undefined,
    Boolean(vehicleId) && canViewVehicleAvailability
  )

  const handleDriverChange = (id: number | null) => {
    onDriverChange(id)
  }

  const handleVehicleChange = (id: number | null, vehicle?: TransportVehicle | null) => {
    setVehicleTouched(true)
    onVehicleChange(id)
    if (!driverId && vehicle?.default_driver_id) {
      onDriverChange(vehicle.default_driver_id)
    }
  }

  const handleSave = () => {
    if (!trip || !canAssign) return
    setFormError(null)
    assign(
      {
        id: trip.id,
        data: {
          driver_id: driverId,
          vehicle_id: vehicleId,
        },
      },
      {
        onError: (error) => {
          setFormError(extractAssignmentFormError(error) ?? getErrorMessage(error, t('فشل التعيين')))
        },
      }
    )
  }

  const suggestedApplied =
    Boolean(suggestedVehicle) && vehicleId === suggestedVehicle?.id && !vehicleTouched

  return (
    <section className={dense ? 'space-y-3' : 'card space-y-3 p-4'}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          {dense ? null : <h2 className="text-sm font-semibold text-slate-800">{t('تعيين السائق والمركبة')}</h2>}
          <p className={dense ? 'text-xs text-slate-500' : 'mt-0.5 text-xs text-slate-500'}>
            
            {t('ابدأ بالسائق — المركبة تُقترح تلقائياً إن وُجدت، ويمكن تغييرها يدوياً.')}
          </p>
        </div>
        {trip && (
          <p className="text-xs text-slate-400">
            {trip.is_assigned || (trip.driver_id && trip.vehicle_id) ? t('معيّنة') : t('غير مكتملة')}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <Label className="text-sm font-semibold text-slate-800">{t('السائق')}</Label>
          <TransportDriverSelect
            value={driverId}
            onChange={handleDriverChange}
            disabled={locked || (!standalone && !canAssign)}
          />
          <TransportAvailabilityWarning
            kind="driver"
            availability={driverAvailability}
            excludeTripId={trip?.id}
          />
          {driverId &&
            canViewDriverAvailability &&
            driverAvailability?.status === 'available' &&
            (driverAvailability.active_trips?.length ?? 0) === 0 && (
              <p className="text-xs font-medium text-emerald-700">{t('السائق متاح')}</p>
            )}
        </div>

        <div className="space-y-2">
          <Label className="text-sm font-semibold text-slate-800">{t('المركبة')}</Label>
          <TransportVehicleSelect
            value={vehicleId}
            onChange={handleVehicleChange}
            disabled={locked || (!standalone && !canAssign)}
          />
          {suggestedApplied && (
            <p className="text-xs text-slate-500">
              
              {t('المركبة المقترحة للسائق')}
              {selectedVehicle || suggestedVehicle
                ? ` — ${formatVehicleLabel({
                    vehicle_code: (selectedVehicle ?? suggestedVehicle)?.vehicle_code,
                    plate_number: (selectedVehicle ?? suggestedVehicle)?.plate_number,
                  })}`
                : ''}
              {' — '}{t('يمكن تغييرها لهذه الرحلة.')}
            </p>
          )}
          {driverId && !suggestedVehicle && !isVehiclesLoading && !vehicleTouched && (
            <p className="text-xs text-slate-500">
              
              {t('لا توجد مركبة افتراضية مرتبطة بهذا السائق — اختر المركبة يدوياً.')}
            </p>
          )}
          <TransportAvailabilityWarning
            kind="vehicle"
            availability={vehicleAvailability}
            excludeTripId={trip?.id}
          />
        </div>
      </div>

      {formError && <p className="text-sm text-red-600">{formError}</p>}

      {!standalone && trip && editable && (
        <Can permission={TRANSPORT_TRIP_PERMISSIONS.assign}>
          <div className="flex justify-end">
            <Button type="button" onClick={handleSave} disabled={isPending || locked}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
              
              {t('حفظ التعيين')}
            </Button>
          </div>
        </Can>
      )}

      {trip && !editable && (
        <p className="text-xs text-slate-500">{t('التعيين مقفل بعد بدء التنفيذ.')}</p>
      )}
    </section>
  )
}
