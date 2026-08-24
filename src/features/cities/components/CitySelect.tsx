import { useCities } from '../hooks/useCities'
import { getPaginatedItems } from '@/lib/normalizePagination'

interface CitySelectProps {
  value: number | null
  onChange: (cityId: number | null) => void
  /** When set, cities are filtered via `country_id` query param. */
  countryId?: number | null
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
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
}: CitySelectProps) {
  const enabled = countryId == null || countryId > 0
  const { data, isLoading } = useCities({
    per_page: 100,
    status: 'active',
    country_id: countryId && countryId > 0 ? countryId : undefined,
  })
  const cities = getPaginatedItems(data)

  return (
    <select
      className={className}
      disabled={disabled || isLoading || !enabled}
      value={value ?? ''}
      onChange={(e) => {
        const raw = e.target.value
        onChange(raw === '' ? null : Number(raw))
      }}
    >
      {(allowEmpty || value == null) && <option value="">{emptyLabel}</option>}
      {cities.map((city) => (
        <option key={city.id} value={city.id}>
          {city.name_ar}
          {city.code ? ` (${city.code})` : ''}
        </option>
      ))}
    </select>
  )
}
