import { useCallback, useMemo, useState } from 'react'
import { useTransportDriver, useTransportDrivers } from '../../hooks/useTransportDrivers'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { getErrorMessage } from '@/lib/axios'
import type { TransportDriverType } from '../../types/transportDriver.types'
import { SearchableSelect } from './SearchableSelect'
import { formatDriverLabel } from '../../utils/transportTrip.helpers'

interface TransportDriverSelectProps {
  value: number | null | undefined
  onChange: (value: number | null) => void
  disabled?: boolean
  driverType?: TransportDriverType
  carrierId?: number | null
  placeholder?: string
  activeOnly?: boolean
}

export function TransportDriverSelect({
  value,
  onChange,
  disabled,
  driverType,
  carrierId,
  placeholder = 'اختر السائق',
  activeOnly = true,
}: TransportDriverSelectProps) {
  const [search, setSearch] = useState('')
  const { data, isLoading, error, refetch } = useTransportDrivers({
    search: search || undefined,
    per_page: 50,
    page: 1,
    status: activeOnly ? 'active' : undefined,
    driver_type: driverType,
    carrier_id: carrierId ?? undefined,
  })
  const { data: selectedDriver } = useTransportDriver(value && value > 0 ? value : undefined)

  const drivers = getPaginatedItems(data)
  const options = useMemo(
    () =>
      drivers.map((driver) => ({
        value: driver.id,
        label: formatDriverLabel({
          driver_code: driver.driver_code,
          name: driver.name_ar,
          phone: driver.phone,
        }),
        hint: driver.is_active ? 'نشط' : 'غير نشط',
      })),
    [drivers]
  )

  const selectedFallback = useMemo(() => {
    if (!selectedDriver) return null
    return {
      value: selectedDriver.id,
      label: formatDriverLabel({
        driver_code: selectedDriver.driver_code,
        name: selectedDriver.name_ar,
        phone: selectedDriver.phone,
      }),
      hint: selectedDriver.is_active ? 'نشط' : 'غير نشط',
    }
  }, [selectedDriver])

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
      onChange={onChange}
      options={options}
      onSearchChange={handleSearchChange}
      isLoading={isLoading}
      disabled={disabled}
      placeholder={placeholder}
      emptyLabel="لا يوجد سائقون"
      selectedFallback={selectedFallback}
      errorMessage={
        error ? `تعذر تحميل السائقين — ${getErrorMessage(error)}` : undefined
      }
    />
  )
}
