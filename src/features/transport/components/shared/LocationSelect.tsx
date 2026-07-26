import { useMemo, useState } from 'react'
import { useTransportLocations } from '../../hooks/useTransportLocations'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { getErrorMessage } from '@/lib/axios'
import { EntityStatus } from '@/features/master-data/types'
import { SearchableSelect } from './SearchableSelect'

interface LocationSelectProps {
  value: number | null | undefined
  onChange: (value: number | null) => void
  disabled?: boolean
  placeholder?: string
  selectedLabel?: string | null
}

export function LocationSelect({
  value,
  onChange,
  disabled,
  placeholder = 'اختر الموقع',
  selectedLabel,
}: LocationSelectProps) {
  const [search, setSearch] = useState('')
  const { data, isLoading, error } = useTransportLocations({
    search: search || undefined,
    status: 'active',
    per_page: 50,
    page: 1,
  })

  const locations = getPaginatedItems(data)
  const options = useMemo(
    () =>
      locations
        .filter((location) => location.status === EntityStatus.Active)
        .map((location) => ({
          value: location.id,
          label: location.name_ar || location.location_code,
          hint: location.city,
        })),
    [locations]
  )

  const selectedFallback = useMemo(() => {
    if (!value || !selectedLabel) return null
    const existing = options.find((option) => option.value === value)
    if (existing) return existing
    return { value, label: selectedLabel }
  }, [options, selectedLabel, value])

  return (
    <SearchableSelect
      value={value}
      onChange={onChange}
      options={options}
      onSearchChange={setSearch}
      isLoading={isLoading}
      disabled={disabled}
      placeholder={placeholder}
      emptyLabel="لا توجد مواقع"
      selectedFallback={selectedFallback}
      errorMessage={error ? `تعذر تحميل المواقع — ${getErrorMessage(error)}` : undefined}
    />
  )
}
