import { useCities } from '../hooks/useCities'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'

interface CitySelectFallback {
  id: number
  name: string
}

interface CitySelectProps {
  value: number | null
  onChange: (cityId: number | null) => void
  /** When set, cities are filtered via `country_id` query param. */
  countryId?: number | null
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
  /** Kept in the list when the city is not returned by the current query. */
  selectedFallback?: CitySelectFallback | null
}

/** Simple reusable city picker; supports optional country_id filter. */
export function CitySelect({
  value,
  onChange,
  countryId,
  disabled,
  allowEmpty = false,
  emptyLabel = '— اختر المدينة —',
  className = 'input w-full',
  selectedFallback,
}: CitySelectProps) {
  const canListCities = useAuthStore((state) => state.hasPermission('cities.index'))
  const enabled = (countryId == null || countryId > 0) && canListCities
  const { data, isLoading } = useCities(
    {
      per_page: 100,
      status: 'active',
      country_id: countryId && countryId > 0 ? countryId : undefined,
    },
    enabled
  )
  const cities = getPaginatedItems(data)
  const hasFallback =
    selectedFallback != null && !cities.some((city) => city.id === selectedFallback.id)

  return (
    <select
      className={className}
      disabled={disabled || (canListCities && isLoading) || (countryId != null && countryId <= 0)}
      value={value ?? ''}
      onChange={(e) => {
        const raw = e.target.value
        onChange(raw === '' ? null : Number(raw))
      }}
    >
      {(allowEmpty || value == null) && <option value="">{emptyLabel}</option>}
      {hasFallback && (
        <option value={selectedFallback.id}>{selectedFallback.name}</option>
      )}
      {cities.map((city) => (
        <option key={city.id} value={city.id}>
          {city.name_ar}
          {city.code ? ` (${city.code})` : ''}
        </option>
      ))}
    </select>
  )
}
