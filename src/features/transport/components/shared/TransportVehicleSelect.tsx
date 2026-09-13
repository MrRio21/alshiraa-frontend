import { useCallback, useMemo, useState } from 'react'
import { useTransportVehicle, useTransportVehicles } from '../../hooks/useTransportVehicles'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { getErrorMessage } from '@/lib/axios'
import type { TransportVehicle, TransportVehicleOwnershipType } from '../../types/transportVehicle.types'
import {
  TransportResourceCombobox,
  type TransportResourceOption,
} from './TransportResourceCombobox'
import { t } from '@/i18n/t'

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

function vehiclePrimaryName(
  vehicle: Pick<TransportVehicle, 'make' | 'model' | 'plate_number' | 'vehicle_code'>
): string {
  const named = [vehicle.make, vehicle.model]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ')
  if (named) return named
  return vehicle.plate_number?.trim() || vehicle.vehicle_code || '—'
}

function toVehicleOption(vehicle: TransportVehicle): TransportResourceOption {
  return {
    value: vehicle.id,
    primary: vehiclePrimaryName(vehicle),
    code: vehicle.vehicle_code?.trim() || null,
  }
}

export function TransportVehicleSelect({
  value,
  onChange,
  disabled,
  ownershipType,
  carrierId,
  excludeVehicleId,
  placeholder = t('اختر المركبة'),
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
  const options = useMemo(() => vehicles.map(toVehicleOption), [vehicles])
  const selectedFallback = useMemo(
    () => (selectedVehicle ? toVehicleOption(selectedVehicle) : null),
    [selectedVehicle]
  )

  const handleSearchChange = useCallback(
    (nextSearch: string) => {
      setSearch(nextSearch)
      if (error) void refetch()
    },
    [error, refetch]
  )

  return (
    <TransportResourceCombobox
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
      searchPlaceholder={t('بحث باللوحة أو الرمز...')}
      emptyLabel={t('لا توجد مركبات')}
      selectedFallback={selectedFallback}
      errorMessage={error ? `تعذر تحميل المركبات — ${getErrorMessage(error)}` : undefined}
    />
  )
}
