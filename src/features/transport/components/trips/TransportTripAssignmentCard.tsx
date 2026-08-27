import {
  formatDriverLabel,
  formatVehicleLabel,
} from '../../utils/transportTrip.helpers'
import type { TransportTrip } from '../../types/transportTrip.type'

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between border-b border-slate-100 pb-2 text-sm gap-4">
      <span className="text-slate-500 flex-shrink-0">{label}</span>
      <span className="font-medium text-slate-800 text-left break-words">{value}</span>
    </div>
  )
}

interface TransportTripAssignmentCardProps {
  trip: TransportTrip
}

/** Read-only assignment summary. Interactive assignment lives in TransportTripFleetAssignment. */
export function TransportTripAssignmentCard({ trip }: TransportTripAssignmentCardProps) {
  if (!trip.driver_id && !trip.vehicle_id) {
    return (
      <div className="card p-6">
        <h2 className="font-semibold text-slate-800 mb-2">التعيين</h2>
        <p className="text-sm text-slate-500">لا يوجد تعيين حالياً.</p>
      </div>
    )
  }

  return (
    <div className="card p-6 space-y-3">
      <h2 className="font-semibold text-slate-800 mb-2">التعيين</h2>
      <DetailRow
        label="السائق:"
        value={
          trip.driver ? (
            <span dir="ltr">
              {formatDriverLabel({
                driver_code: trip.driver.driver_code,
                name: trip.driver.name_ar ?? trip.driver.name,
                phone: trip.driver.phone,
              })}
            </span>
          ) : (
            '—'
          )
        }
      />
      <DetailRow
        label="المركبة:"
        value={
          trip.vehicle ? (
            <span dir="ltr">
              {formatVehicleLabel({
                vehicle_code: trip.vehicle.vehicle_code,
                plate_key: trip.vehicle.plate_number,
              })}
            </span>
          ) : (
            '—'
          )
        }
      />
    </div>
  )
}
