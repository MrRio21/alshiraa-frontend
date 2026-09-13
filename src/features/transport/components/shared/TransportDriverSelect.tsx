import { useCallback, useMemo, useState } from 'react'
import { useTransportDriver, useTransportDrivers } from '../../hooks/useTransportDrivers'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { getErrorMessage } from '@/lib/axios'
import type { TransportDriver, TransportDriverType } from '../../types/transportDriver.types'
import {
  TransportResourceCombobox,
  type TransportResourceOption,
} from './TransportResourceCombobox'
import { t } from '@/i18n/t'

interface TransportDriverSelectProps {
  value: number | null | undefined
  onChange: (value: number | null) => void
  disabled?: boolean
  driverType?: TransportDriverType
  carrierId?: number | null
  placeholder?: string
  activeOnly?: boolean
}

function driverPrimaryName(driver: Pick<TransportDriver, 'name_ar' | 'name_en' | 'driver_code'>): string {
  return driver.name_ar?.trim() || driver.name_en?.trim() || driver.driver_code || '—'
}

function toDriverOption(driver: TransportDriver): TransportResourceOption {
  return {
    value: driver.id,
    primary: driverPrimaryName(driver),
    code: driver.driver_code?.trim() || null,
  }
}

export function TransportDriverSelect({
  value,
  onChange,
  disabled,
  driverType,
  carrierId,
  placeholder = t('اختر السائق'),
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
  const options = useMemo(() => drivers.map(toDriverOption), [drivers])
  const selectedFallback = useMemo(
    () => (selectedDriver ? toDriverOption(selectedDriver) : null),
    [selectedDriver]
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
      onChange={onChange}
      options={options}
      onSearchChange={handleSearchChange}
      isLoading={isLoading}
      disabled={disabled}
      placeholder={placeholder}
      searchPlaceholder={t('بحث بالاسم أو الرمز...')}
      emptyLabel={t('لا يوجد سائقون')}
      selectedFallback={selectedFallback}
      errorMessage={error ? `تعذر تحميل السائقين — ${getErrorMessage(error)}` : undefined}
    />
  )
}
