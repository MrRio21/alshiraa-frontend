import { getPaginatedItems } from '@/lib/normalizePagination'
import { useTransportVehicles } from '../../hooks/useTransportVehicles'
import { TransportVehicleCategory } from '../../types/transportVehicle.types'
import { formatVehiclePlate } from '../../utils/transportEnums'
import { selectClassName } from './formUtils'

interface ParentVehicleSelectProps {
  value: number | null | undefined
  onChange: (value: number | null) => void
  excludeId?: number
  disabled?: boolean
}

export function ParentVehicleSelect({
  value,
  onChange,
  excludeId,
  disabled,
}: ParentVehicleSelectProps) {
  const { data, isLoading, error } = useTransportVehicles({ per_page: 200 })

  const vehicles = getPaginatedItems(data).filter(
    (v) =>
      v.id !== excludeId && v.vehicle_category !== TransportVehicleCategory.Trailer
  )

  if (error) {
    return (
      <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
        تعذر تحميل المركبات — تحقق من صلاحية transport-vehicles.index
      </p>
    )
  }

  return (
    <select
      className={selectClassName}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
      disabled={disabled || isLoading}
    >
      <option value="">{isLoading ? 'جارٍ التحميل...' : 'اختر المركبة الأم'}</option>
      {vehicles.map((vehicle) => (
        <option key={vehicle.id} value={vehicle.id}>
          {vehicle.vehicle_code} — {formatVehiclePlate(vehicle)}
        </option>
      ))}
    </select>
  )
}
