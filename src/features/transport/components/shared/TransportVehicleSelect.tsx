import { useCallback, useMemo, useState } from 'react'
import { useTransportVehicle, useTransportVehicles } from '../../hooks/useTransportVehicles'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { getErrorMessage } from '@/lib/axios'
import type { TransportVehicle, TransportVehicleOwnershipType } from '../../types/transportVehicle.types'
import { formatVehiclePlate } from '../../utils/transportEnums'
import { SearchableSelect } from './SearchableSelect'
import { formatVehicleLabel } from '../../utils/transportTrip.helpers'

interface TransportVehicleSelectProps {
  value: number | null | undefined
  onChange: (value: number | null, vehicle?: TransportVehicle | null) => void
  disabled?: boolean
  ownershipType?: TransportVehicleOwnershipType
  carrierId?: number | null
  excludeVehicleId?: number | null
  placeholder?: string
  activeOnly?: boolean
}

export function TransportVehicleSelect({
  value,
  onChange,
  disabled,
  ownershipType,
  carrierId,
  excludeVehicleId,
  placeholder = 'اختر المركبة',
  activeOnly = true,
}: TransportVehicleSelectProps) {
  const [search, setSearch] = useState('')
  const { data, isLoading, error, refetch } = useTransportVehicles({
    search: search || undefined,
    per_page: 50,
    page: 1,
    status: activeOnly ? 'active' : undefined,
    ownership_type: ownershipType,
    carrier_id: carrierId ?? undefined,
  })
  const { data: selectedVehicle } = useTransportVehicle(value && value > 0 ? value : undefined)

  const vehicles = getPaginatedItems(data).filter((v) => v.id !== excludeVehicleId)
  const options = useMemo(
    () =>
      vehicles.map((vehicle) => ({
        value: vehicle.id,
        label: formatVehicleLabel({
          vehicle_code: vehicle.vehicle_code,
          plate_key: formatVehiclePlate(vehicle),
        }),
        hint: vehicle.is_active ? 'نشط' : 'غير نشط',
      })),
    [vehicles]
  )

  const selectedFallback = useMemo(() => {
    if (!selectedVehicle) return null
    return {
      value: selectedVehicle.id,
      label: formatVehicleLabel({
        vehicle_code: selectedVehicle.vehicle_code,
        plate_key: formatVehiclePlate(selectedVehicle),
      }),
      hint: selectedVehicle.is_active ? 'نشط' : 'غير نشط',
    }
  }, [selectedVehicle])

  const handleSearchChange = useCallback(
    (nextSearch: string) => {
      setSearch(nextSearch)
      if (error) void refetch()
    },
    [error, refetch]
  )

  return (
    <SearchableSelect
      value={value}
      onChange={(id) =>
        onChange(
          id,
          id == null ? null : (vehicles.find((vehicle) => vehicle.id === id) ?? selectedVehicle ?? null)
        )
      }
      options={options}
      onSearchChange={handleSearchChange}
      isLoading={isLoading}
      disabled={disabled}
      placeholder={placeholder}
      emptyLabel="لا توجد مركبات"
      selectedFallback={selectedFallback}
      errorMessage={
        error ? `تعذر تحميل المركبات — ${getErrorMessage(error)}` : undefined
      }
    />
  )
}
