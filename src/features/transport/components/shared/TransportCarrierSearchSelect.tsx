import { useCallback, useMemo, useState } from 'react'
import { useTransportCarrier, useTransportCarriers } from '../../hooks/useTransportCarriers'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { getErrorMessage } from '@/lib/axios'
import { SearchableSelect } from './SearchableSelect'

interface TransportCarrierSearchSelectProps {
  value: number | null | undefined
  onChange: (value: number | null) => void
  disabled?: boolean
  activeOnly?: boolean
}

export function TransportCarrierSearchSelect({
  value,
  onChange,
  disabled,
  activeOnly = true,
}: TransportCarrierSearchSelectProps) {
  const [search, setSearch] = useState('')
  const { data, isLoading, error, refetch } = useTransportCarriers({
    search: search || undefined,
    per_page: 50,
    page: 1,
    status: activeOnly ? 'active' : undefined,
  })
  const { data: selectedCarrier } = useTransportCarrier(value && value > 0 ? value : undefined)

  const carriers = getPaginatedItems(data)
  const options = useMemo(
    () =>
      carriers.map((carrier) => ({
        value: carrier.id,
        label: `${carrier.name_ar} (${carrier.carrier_code})`,
        hint: carrier.city?.name_ar ?? undefined,
      })),
    [carriers]
  )

  const selectedFallback = useMemo(() => {
    if (!selectedCarrier) return null
    return {
      value: selectedCarrier.id,
      label: `${selectedCarrier.name_ar} (${selectedCarrier.carrier_code})`,
      hint: selectedCarrier.city?.name_ar ?? undefined,
    }
  }, [selectedCarrier])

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
      placeholder="اختر شركة النقل"
      emptyLabel="لا توجد شركات نقل"
      selectedFallback={selectedFallback}
      errorMessage={
        error ? `تعذر تحميل شركات النقل — ${getErrorMessage(error)}` : undefined
      }
    />
  )
}
